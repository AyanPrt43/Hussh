package com.veil.chat;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.media.ThumbnailUtils;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Size;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(
    name = "VeilGallery",
    permissions = {
        @Permission(
            strings = { Manifest.permission.READ_MEDIA_IMAGES, Manifest.permission.READ_MEDIA_VIDEO },
            alias = "media33"
        ),
        @Permission(
            strings = { Manifest.permission.READ_EXTERNAL_STORAGE },
            alias = "storageOld"
        )
    }
)
public class VeilGalleryPlugin extends Plugin {
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    private static class MediaMeta {
        String id;
        String type;
        long dateSec;
        int durationSec;
        String bucketId;
        String bucketName;
        long rawId;
    }

    private String permAlias() {
        return Build.VERSION.SDK_INT >= 33 ? "media33" : "storageOld";
    }

    private String currentStatusString() {
        return getPermissionState(permAlias()) == PermissionState.GRANTED ? "granted" : "denied";
    }

    @PluginMethod
    public void checkAndRequestPermission(PluginCall call) {
        String alias = permAlias();
        if (getPermissionState(alias) == PermissionState.GRANTED) {
            call.resolve(new JSObject().put("status", "granted"));
            return;
        }
        requestPermissionForAlias(alias, call, "permCallback");
    }

    @PermissionCallback
    private void permCallback(PluginCall call) {
        call.resolve(new JSObject().put("status", currentStatusString()));
    }

    private List<MediaMeta> queryAllMediaMeta(String albumId) {
        List<MediaMeta> list = new ArrayList<>();
        ContentResolver cr = getContext().getContentResolver();
        boolean onlyVideos = "videos".equals(albumId);
        boolean filterBucket = albumId != null && !albumId.isEmpty() && !"recents".equals(albumId) && !"all".equals(albumId) && !onlyVideos;

        if (!onlyVideos) {
            String[] imgProj = {
                MediaStore.Images.Media._ID,
                MediaStore.Images.Media.DATE_ADDED,
                MediaStore.Images.Media.BUCKET_ID,
                MediaStore.Images.Media.BUCKET_DISPLAY_NAME
            };
            String sel = filterBucket ? (MediaStore.Images.Media.BUCKET_ID + " = ?") : null;
            String[] args = filterBucket ? new String[] { albumId } : null;
            try (Cursor cur = cr.query(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, imgProj, sel, args, MediaStore.Images.Media.DATE_ADDED + " DESC")) {
                if (cur != null) {
                    int cId = cur.getColumnIndexOrThrow(MediaStore.Images.Media._ID);
                    int cDate = cur.getColumnIndexOrThrow(MediaStore.Images.Media.DATE_ADDED);
                    int cBId = cur.getColumnIndexOrThrow(MediaStore.Images.Media.BUCKET_ID);
                    int cBName = cur.getColumnIndexOrThrow(MediaStore.Images.Media.BUCKET_DISPLAY_NAME);
                    while (cur.moveToNext() && list.size() < 600) {
                        MediaMeta m = new MediaMeta();
                        m.rawId = cur.getLong(cId);
                        m.id = "img:" + m.rawId;
                        m.type = "photo";
                        m.dateSec = cur.getLong(cDate);
                        m.durationSec = 0;
                        m.bucketId = cur.getString(cBId);
                        m.bucketName = cur.getString(cBName);
                        list.add(m);
                    }
                }
            } catch (Exception ignored) {}
        }

        String[] vidProj = {
            MediaStore.Video.Media._ID,
            MediaStore.Video.Media.DATE_ADDED,
            MediaStore.Video.Media.DURATION,
            MediaStore.Video.Media.BUCKET_ID,
            MediaStore.Video.Media.BUCKET_DISPLAY_NAME
        };
        String vidSel = filterBucket ? (MediaStore.Video.Media.BUCKET_ID + " = ?") : null;
        String[] vidArgs = filterBucket ? new String[] { albumId } : null;
        try (Cursor cur = cr.query(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, vidProj, vidSel, vidArgs, MediaStore.Video.Media.DATE_ADDED + " DESC")) {
            if (cur != null) {
                int cId = cur.getColumnIndexOrThrow(MediaStore.Video.Media._ID);
                int cDate = cur.getColumnIndexOrThrow(MediaStore.Video.Media.DATE_ADDED);
                int cDur = cur.getColumnIndexOrThrow(MediaStore.Video.Media.DURATION);
                int cBId = cur.getColumnIndexOrThrow(MediaStore.Video.Media.BUCKET_ID);
                int cBName = cur.getColumnIndexOrThrow(MediaStore.Video.Media.BUCKET_DISPLAY_NAME);
                while (cur.moveToNext() && list.size() < 900) {
                    MediaMeta m = new MediaMeta();
                    m.rawId = cur.getLong(cId);
                    m.id = "vid:" + m.rawId;
                    m.type = "video";
                    m.dateSec = cur.getLong(cDate);
                    m.durationSec = Math.max(1, Math.round(cur.getLong(cDur) / 1000f));
                    m.bucketId = cur.getString(cBId);
                    m.bucketName = cur.getString(cBName);
                    list.add(m);
                }
            }
        } catch (Exception ignored) {}

        Collections.sort(list, (a, b) -> Long.compare(b.dateSec, a.dateSec));
        return list;
    }

    private String loadThumbDataUrl(MediaMeta m, int px) {
        ContentResolver cr = getContext().getContentResolver();
        Uri uri = "video".equals(m.type)
            ? ContentUris.withAppendedId(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, m.rawId)
            : ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, m.rawId);
        Bitmap bmp = null;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                bmp = cr.loadThumbnail(uri, new Size(px, px), null);
            } else if ("video".equals(m.type)) {
                bmp = MediaStore.Video.Thumbnails.getThumbnail(cr, m.rawId, MediaStore.Video.Thumbnails.MINI_KIND, null);
            } else {
                bmp = MediaStore.Images.Thumbnails.getThumbnail(cr, m.rawId, MediaStore.Images.Thumbnails.MINI_KIND, null);
            }
        } catch (Exception ignored) {}
        if (bmp == null) return null;
        try {
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            bmp.compress(Bitmap.CompressFormat.JPEG, 72, baos);
            bmp.recycle();
            return "data:image/jpeg;base64," + Base64.encodeToString(baos.toByteArray(), Base64.NO_WRAP);
        } catch (Exception ex) {
            return null;
        }
    }

    @PluginMethod
    public void listAlbums(PluginCall call) {
        if (getPermissionState(permAlias()) != PermissionState.GRANTED) {
            call.resolve(new JSObject().put("albums", new JSArray()).put("status", "denied"));
            return;
        }
        executor.execute(() -> {
            List<MediaMeta> all = queryAllMediaMeta("recents");
            JSArray albums = new JSArray();
            if (!all.isEmpty()) {
                JSObject rec = new JSObject();
                rec.put("id", "recents");
                rec.put("title", "Recents");
                rec.put("count", all.size());
                String cov = loadThumbDataUrl(all.get(0), 160);
                rec.put("coverUrl", cov != null ? cov : "");
                albums.put(rec);
            }

            List<MediaMeta> vids = new ArrayList<>();
            Map<String, List<MediaMeta>> buckets = new LinkedHashMap<>();
            for (MediaMeta m : all) {
                if ("video".equals(m.type)) vids.add(m);
                if (m.bucketId != null && !m.bucketId.isEmpty()) {
                    buckets.computeIfAbsent(m.bucketId, k -> new ArrayList<>()).add(m);
                }
            }
            if (!vids.isEmpty()) {
                JSObject vObj = new JSObject();
                vObj.put("id", "videos");
                vObj.put("title", "Videos");
                vObj.put("count", vids.size());
                String cov = loadThumbDataUrl(vids.get(0), 160);
                vObj.put("coverUrl", cov != null ? cov : "");
                albums.put(vObj);
            }

            for (Map.Entry<String, List<MediaMeta>> ent : buckets.entrySet()) {
                List<MediaMeta> bList = ent.getValue();
                if (bList.isEmpty()) continue;
                MediaMeta first = bList.get(0);
                JSObject bObj = new JSObject();
                bObj.put("id", ent.getKey());
                bObj.put("title", first.bucketName != null ? first.bucketName : "Album");
                bObj.put("count", bList.size());
                String cov = loadThumbDataUrl(first, 160);
                bObj.put("coverUrl", cov != null ? cov : "");
                albums.put(bObj);
            }

            call.resolve(new JSObject().put("albums", albums).put("status", "granted"));
        });
    }

    @PluginMethod
    public void listMedia(PluginCall call) {
        if (getPermissionState(permAlias()) != PermissionState.GRANTED) {
            call.resolve(new JSObject().put("items", new JSArray()).put("hasMore", false).put("total", 0).put("status", "denied"));
            return;
        }
        String albumId = call.getString("albumId", "recents");
        int offset = Math.max(0, call.getInt("offset", 0));
        int limit = Math.min(120, Math.max(1, call.getInt("limit", 60)));

        executor.execute(() -> {
            List<MediaMeta> all = queryAllMediaMeta(albumId);
            int total = all.size();
            JSArray items = new JSArray();
            int end = Math.min(total, offset + limit);
            for (int i = offset; i < end; i++) {
                MediaMeta m = all.get(i);
                String thumb = loadThumbDataUrl(m, 240);
                if (thumb == null) continue;
                JSObject obj = new JSObject();
                obj.put("id", m.id);
                obj.put("type", m.type);
                obj.put("durationSec", m.durationSec);
                obj.put("ts", m.dateSec * 1000L);
                obj.put("thumbUrl", thumb);
                items.put(obj);
            }
            call.resolve(
                new JSObject()
                    .put("items", items)
                    .put("hasMore", end < total)
                    .put("total", total)
                    .put("status", "granted")
            );
        });
    }

    @PluginMethod
    public void getMediaFile(PluginCall call) {
        String id = call.getString("id", "");
        boolean hd = Boolean.TRUE.equals(call.getBoolean("hd", true));
        if (id == null || (!id.startsWith("img:") && !id.startsWith("vid:"))) {
            call.reject("Invalid media id");
            return;
        }
        executor.execute(() -> {
            ContentResolver cr = getContext().getContentResolver();
            try {
                boolean isVid = id.startsWith("vid:");
                long rawId = Long.parseLong(id.substring(4));
                Uri uri = isVid
                    ? ContentUris.withAppendedId(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, rawId)
                    : ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, rawId);

                if (isVid) {
                    ByteArrayOutputStream baos = new ByteArrayOutputStream();
                    try (InputStream is = cr.openInputStream(uri)) {
                        if (is == null) {
                            call.reject("Cannot read video");
                            return;
                        }
                        byte[] buf = new byte[16384];
                        int n;
                        int totalRead = 0;
                        while ((n = is.read(buf)) != -1) {
                            totalRead += n;
                            if (totalRead > 26 * 1024 * 1024) {
                                call.reject("Video exceeds 26 MB mobile transfer limit");
                                return;
                            }
                            baos.write(buf, 0, n);
                        }
                    }
                    byte[] bytes = baos.toByteArray();
                    String mime = cr.getType(uri);
                    if (mime == null || !mime.startsWith("video/")) mime = "video/mp4";
                    call.resolve(
                        new JSObject()
                            .put("type", "video")
                            .put("dataUrl", "data:" + mime + ";base64," + Base64.encodeToString(bytes, Base64.NO_WRAP))
                            .put("sizeLabel", formatSize(bytes.length))
                    );
                    return;
                }

                BitmapFactory.Options bounds = new BitmapFactory.Options();
                bounds.inJustDecodeBounds = true;
                try (InputStream is = cr.openInputStream(uri)) {
                    BitmapFactory.decodeStream(is, null, bounds);
                }
                int maxPx = hd ? 2048 : 1280;
                int sample = 1;
                while ((bounds.outWidth / sample) > maxPx * 2 || (bounds.outHeight / sample) > maxPx * 2) {
                    sample *= 2;
                }
                BitmapFactory.Options decOpts = new BitmapFactory.Options();
                decOpts.inSampleSize = sample;
                Bitmap bmp;
                try (InputStream is = cr.openInputStream(uri)) {
                    bmp = BitmapFactory.decodeStream(is, null, decOpts);
                }
                if (bmp == null) {
                    call.reject("Cannot decode photo");
                    return;
                }
                int orientation = ExifInterface.ORIENTATION_NORMAL;
                try (InputStream is = cr.openInputStream(uri)) {
                    if (is != null) {
                        orientation = new ExifInterface(is).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL);
                    }
                } catch (Exception ignored) {}
                Bitmap oriented = rotateBitmapIfNeeded(bmp, orientation);
                if (oriented != bmp) bmp.recycle();

                int w = oriented.getWidth();
                int h = oriented.getHeight();
                if (Math.max(w, h) > maxPx) {
                    float scale = maxPx / (float) Math.max(w, h);
                    Bitmap scaled = Bitmap.createScaledBitmap(oriented, Math.round(w * scale), Math.round(h * scale), true);
                    oriented.recycle();
                    oriented = scaled;
                }
                ByteArrayOutputStream baos = new ByteArrayOutputStream();
                oriented.compress(Bitmap.CompressFormat.JPEG, hd ? 90 : 82, baos);
                oriented.recycle();
                byte[] bytes = baos.toByteArray();
                call.resolve(
                    new JSObject()
                        .put("type", "photo")
                        .put("dataUrl", "data:image/jpeg;base64," + Base64.encodeToString(bytes, Base64.NO_WRAP))
                        .put("sizeLabel", formatSize(bytes.length))
                );
            } catch (Exception ex) {
                call.reject(ex.getMessage() != null ? ex.getMessage() : "Failed reading media");
            }
        });
    }

    private static Bitmap rotateBitmapIfNeeded(Bitmap bmp, int orientation) {
        Matrix m = new Matrix();
        switch (orientation) {
            case ExifInterface.ORIENTATION_ROTATE_90: m.postRotate(90); break;
            case ExifInterface.ORIENTATION_ROTATE_180: m.postRotate(180); break;
            case ExifInterface.ORIENTATION_ROTATE_270: m.postRotate(270); break;
            case ExifInterface.ORIENTATION_FLIP_HORIZONTAL: m.postScale(-1, 1); break;
            default: return bmp;
        }
        return Bitmap.createBitmap(bmp, 0, 0, bmp.getWidth(), bmp.getHeight(), m, true);
    }

    private static String formatSize(long bytes) {
        if (bytes < 1024) return bytes + " B";
        if (bytes < 1024 * 1024) return String.format("%.1f KB", bytes / 1024.0);
        return String.format("%.1f MB", bytes / (1024.0 * 1024.0));
    }

    @PluginMethod
    public void saveMediaToGallery(PluginCall call) {
        String dataUrl = call.getString("dataUrl", "");
        if (dataUrl == null || !dataUrl.startsWith("data:") || !dataUrl.contains(",")) {
            call.reject("Invalid media dataUrl.");
            return;
        }
        int comma = dataUrl.indexOf(',');
        String header = dataUrl.substring(5, comma);
        String mime = header.contains(";") ? header.substring(0, header.indexOf(';')).trim().toLowerCase() : header.trim().toLowerCase();
        String b64 = dataUrl.substring(comma + 1);
        String reqType = call.getString("type", mime.startsWith("video/") ? "video" : "photo");
        boolean isVid = "video".equals(reqType) || mime.startsWith("video/");

        executor.execute(() -> {
            try {
                byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
                ContentResolver cr = getContext().getContentResolver();
                String ext = isVid ? (mime.contains("webm") ? "webm" : "mp4") : (mime.contains("png") ? "png" : "jpg");
                String finalMime = mime.isEmpty() ? (isVid ? "video/mp4" : "image/jpeg") : mime;
                String name = "Hussh_" + System.currentTimeMillis() + "." + ext;

                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                values.put(MediaStore.MediaColumns.MIME_TYPE, finalMime);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    values.put(
                        MediaStore.MediaColumns.RELATIVE_PATH,
                        (isVid ? Environment.DIRECTORY_MOVIES : Environment.DIRECTORY_PICTURES) + "/Hussh"
                    );
                    values.put(MediaStore.MediaColumns.IS_PENDING, 1);
                }

                Uri collection = isVid
                    ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI
                    : MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
                Uri itemUri = cr.insert(collection, values);
                if (itemUri == null) {
                    call.reject("Could not create MediaStore entry.");
                    return;
                }
                try (OutputStream os = cr.openOutputStream(itemUri)) {
                    if (os == null) {
                        cr.delete(itemUri, null, null);
                        call.reject("Could not open gallery output stream.");
                        return;
                    }
                    os.write(bytes);
                    os.flush();
                } catch (Exception writeErr) {
                    cr.delete(itemUri, null, null);
                    throw writeErr;
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentValues doneVals = new ContentValues();
                    doneVals.put(MediaStore.MediaColumns.IS_PENDING, 0);
                    cr.update(itemUri, doneVals, null, null);
                }

                long rawId = ContentUris.parseId(itemUri);
                String assetId = (isVid ? "vid:" : "img:") + rawId;
                call.resolve(
                    new JSObject()
                        .put("saved", true)
                        .put("id", assetId)
                        .put("type", isVid ? "video" : "photo")
                );
            } catch (Exception ex) {
                call.reject("Failed saving to Gallery: " + (ex.getMessage() != null ? ex.getMessage() : "Unknown error"));
            }
        });
    }

    @PluginMethod
    public void checkMediaExists(PluginCall call) {
        JSArray ids = call.getArray("ids");
        if (ids == null || ids.length() == 0) {
            call.resolve(new JSObject().put("results", new JSObject()));
            return;
        }
        executor.execute(() -> {
            JSObject results = new JSObject();
            ContentResolver cr = getContext().getContentResolver();
            for (int i = 0; i < ids.length(); i++) {
                String id = "";
                try {
                    id = ids.getString(i);
                } catch (Exception ignored) {}
                if (id == null || (!id.startsWith("img:") && !id.startsWith("vid:"))) continue;
                boolean exists = false;
                try {
                    boolean isVid = id.startsWith("vid:");
                    long rawId = Long.parseLong(id.substring(4));
                    Uri uri = isVid
                        ? ContentUris.withAppendedId(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, rawId)
                        : ContentUris.withAppendedId(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, rawId);
                    String[] proj = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
                        ? new String[] { MediaStore.MediaColumns._ID, MediaStore.MediaColumns.IS_TRASHED }
                        : new String[] { MediaStore.MediaColumns._ID };
                    try (Cursor cur = cr.query(uri, proj, null, null, null)) {
                        if (cur != null && cur.moveToFirst()) {
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                                int col = cur.getColumnIndex(MediaStore.MediaColumns.IS_TRASHED);
                                exists = col < 0 || cur.getInt(col) == 0;
                            } else {
                                exists = true;
                            }
                        }
                    }
                } catch (Exception ignored) {
                    exists = false;
                }
                results.put(id, exists);
            }
            call.resolve(new JSObject().put("results", results));
        });
    }
}
