package com.veil.chat;

import android.Manifest;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.ImageFormat;
import android.graphics.Matrix;
import android.graphics.Outline;
import android.graphics.Rect;
import android.graphics.SurfaceTexture;
import android.hardware.camera2.CameraAccessException;
import android.hardware.camera2.CameraCaptureSession;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraDevice;
import android.hardware.camera2.CameraManager;
import android.hardware.camera2.CaptureRequest;
import android.hardware.camera2.TotalCaptureResult;
import android.hardware.camera2.params.MeteringRectangle;
import android.hardware.camera2.params.StreamConfigurationMap;
import android.media.ExifInterface;
import android.media.Image;
import android.media.ImageReader;
import android.media.MediaRecorder;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.util.Base64;
import android.util.Size;
import android.view.Surface;
import android.view.TextureView;
import android.view.View;
import android.view.ViewGroup;
import android.view.ViewOutlineProvider;
import android.webkit.WebView;
import android.widget.FrameLayout;
import androidx.annotation.NonNull;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.nio.ByteBuffer;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.Semaphore;

@CapacitorPlugin(
    name = "VeilCamera",
    permissions = {
        @Permission(strings = { Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO }, alias = "camAudio")
    }
)
public class VeilCameraPlugin extends Plugin {
    private HandlerThread bgThread;
    private Handler bgHandler;
    private CameraDevice cameraDevice;
    private CameraCaptureSession captureSession;
    private CaptureRequest.Builder previewBuilder;
    private ImageReader imageReader;
    private MediaRecorder mediaRecorder;

    private FrameLayout previewHost;
    private TextureView textureView;
    private final Semaphore camLock = new Semaphore(1);

    private String currentCameraId;
    private String currentFacing = "environment";
    private String currentMode = "PHOTO";
    private String currentFlash = "off";
    private float currentZoom = 1.0f;
    private boolean isVideoNoteCircle = false;
    private Size previewSize = new Size(1280, 960);
    private Size captureSize = new Size(1440, 1080);
    private Rect sensorActiveArray;
    private int sensorOrientation = 90;
    private float maxHardwareZoom = 2.0f;

    private float frameX = 0, frameY = 0, frameW = 0, frameH = 0, cornerRadiusDp = 22f;
    private boolean isRecording = false;
    private long recStartMs = 0L;
    private File activeVideoFile;

    private void startBgThread() {
        if (bgThread == null) {
            bgThread = new HandlerThread("HusshCamBg");
            bgThread.start();
            bgHandler = new Handler(bgThread.getLooper());
        }
    }

    private void stopBgThread() {
        if (bgThread != null) {
            bgThread.quitSafely();
            try {
                bgThread.join();
            } catch (InterruptedException ignored) {}
            bgThread = null;
            bgHandler = null;
        }
    }

    private void setWebViewTransparent(boolean transparent) {
        getActivity().runOnUiThread(() -> {
            WebView wv = getBridge() != null ? getBridge().getWebView() : null;
            if (wv == null) return;
            if (transparent) {
                wv.setBackgroundColor(Color.TRANSPARENT);
                wv.setLayerType(View.LAYER_TYPE_HARDWARE, null);
                if (wv.getParent() instanceof View) {
                    ((View) wv.getParent()).setBackgroundColor(Color.BLACK);
                }
            } else {
                wv.setBackgroundColor(Color.BLACK);
            }
        });
    }

    private void ensurePreviewViews() {
        getActivity().runOnUiThread(() -> {
            WebView wv = getBridge() != null ? getBridge().getWebView() : null;
            if (wv == null || !(wv.getParent() instanceof ViewGroup)) return;
            ViewGroup parent = (ViewGroup) wv.getParent();
            if (previewHost == null) {
                previewHost = new FrameLayout(getContext());
                previewHost.setBackgroundColor(Color.BLACK);
                previewHost.setClipToOutline(true);
                textureView = new TextureView(getContext());
                previewHost.addView(textureView, new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.MATCH_PARENT
                ));
                parent.addView(previewHost, 0);
            }
            applyLayoutFrameOnMain();
        });
    }

    private void applyLayoutFrameOnMain() {
        if (previewHost == null) return;
        float density = getContext().getResources().getDisplayMetrics().density;
        ViewGroup.MarginLayoutParams lp = (ViewGroup.MarginLayoutParams) previewHost.getLayoutParams();
        if (lp != null && frameW > 0 && frameH > 0) {
            lp.width = Math.round(frameW * density);
            lp.height = Math.round(frameH * density);
            lp.leftMargin = Math.round(frameX * density);
            lp.topMargin = Math.round(frameY * density);
            previewHost.setLayoutParams(lp);
        }
        final float radPx = isVideoNoteCircle ? 9999f : (cornerRadiusDp * density);
        previewHost.setOutlineProvider(new ViewOutlineProvider() {
            @Override
            public void getOutline(View view, Outline outline) {
                if (isVideoNoteCircle) {
                    int s = Math.min(view.getWidth(), view.getHeight());
                    int ox = (view.getWidth() - s) / 2;
                    int oy = (view.getHeight() - s) / 2;
                    outline.setOval(ox, oy, ox + s, oy + s);
                } else {
                    outline.setRoundRect(0, 0, view.getWidth(), view.getHeight(), radPx);
                }
            }
        });
        previewHost.setClipToOutline(true);
        configureTextureTransform();
    }

    private void configureTextureTransform() {
        if (textureView == null || !textureView.isAvailable()) return;
        int viewW = textureView.getWidth();
        int viewH = textureView.getHeight();
        if (viewW <= 0 || viewH <= 0) return;

        // Camera sensor outputs landscape buffer (e.g. 1280x960); portrait display displays rotated 960x1280
        float bufW = (sensorOrientation == 90 || sensorOrientation == 270) ? previewSize.getHeight() : previewSize.getWidth();
        float bufH = (sensorOrientation == 90 || sensorOrientation == 270) ? previewSize.getWidth() : previewSize.getHeight();

        float scaleX = 1.0f;
        float scaleY = 1.0f;
        float viewAspect = (float) viewW / (float) viewH;
        float bufAspect = bufW / bufH;
        if (viewAspect > bufAspect) {
            scaleY = viewAspect / bufAspect;
        } else {
            scaleX = bufAspect / viewAspect;
        }
        Matrix mat = new Matrix();
        mat.setScale(scaleX, scaleY, viewW / 2f, viewH / 2f);
        textureView.setTransform(mat);
    }

    private String pickCameraId(CameraManager cm, String facing) throws CameraAccessException {
        int wantFacing = "user".equals(facing)
            ? CameraCharacteristics.LENS_FACING_FRONT
            : CameraCharacteristics.LENS_FACING_BACK;
        String fallback = null;
        for (String id : cm.getCameraIdList()) {
            CameraCharacteristics cc = cm.getCameraCharacteristics(id);
            Integer lf = cc.get(CameraCharacteristics.LENS_FACING);
            if (lf != null && lf == wantFacing) {
                return id;
            }
            if (fallback == null) fallback = id;
        }
        return fallback;
    }

    private Size choose4x3Size(Size[] choices, int maxLongEdge) {
        if (choices == null || choices.length == 0) return new Size(1280, 960);
        Size best = null;
        long bestArea = 0;
        for (Size s : choices) {
            int w = s.getWidth();
            int h = s.getHeight();
            if (Math.max(w, h) > maxLongEdge) continue;
            double ratio = (double) Math.max(w, h) / Math.max(1, Math.min(w, h));
            if (Math.abs(ratio - (4.0 / 3.0)) < 0.06) {
                long area = (long) w * h;
                if (area > bestArea) {
                    bestArea = area;
                    best = s;
                }
            }
        }
        if (best != null) return best;
        return choices[0];
    }

    private void openSelectedCamera(PluginCall startCall) {
        startBgThread();
        CameraManager cm = (CameraManager) getContext().getSystemService(Context.CAMERA_SERVICE);
        if (cm == null) {
            if (startCall != null) startCall.reject("Camera service unavailable");
            return;
        }
        try {
            currentCameraId = pickCameraId(cm, currentFacing);
            if (currentCameraId == null) {
                if (startCall != null) startCall.reject("No camera found");
                return;
            }
            CameraCharacteristics cc = cm.getCameraCharacteristics(currentCameraId);
            sensorActiveArray = cc.get(CameraCharacteristics.SENSOR_INFO_ACTIVE_ARRAY_SIZE);
            Integer ori = cc.get(CameraCharacteristics.SENSOR_ORIENTATION);
            sensorOrientation = ori != null ? ori : 90;
            Float maxZ = cc.get(CameraCharacteristics.SCALER_AVAILABLE_MAX_DIGITAL_ZOOM);
            maxHardwareZoom = maxZ != null ? Math.min(6.0f, Math.max(1.0f, maxZ)) : 2.0f;

            StreamConfigurationMap map = cc.get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP);
            if (map != null) {
                previewSize = choose4x3Size(map.getOutputSizes(SurfaceTexture.class), 1440);
                captureSize = choose4x3Size(map.getOutputSizes(ImageFormat.JPEG), 1920);
            }

            if (imageReader != null) imageReader.close();
            imageReader = ImageReader.newInstance(captureSize.getWidth(), captureSize.getHeight(), ImageFormat.JPEG, 2);

            camLock.acquire();
            cm.openCamera(currentCameraId, new CameraDevice.StateCallback() {
                @Override
                public void onOpened(@NonNull CameraDevice camera) {
                    camLock.release();
                    cameraDevice = camera;
                    startPreviewSession();
                    if (startCall != null) {
                        JSObject res = new JSObject();
                        res.put("started", true);
                        res.put("hasUltraWide", false);
                        res.put("maxZoom", maxHardwareZoom);
                        startCall.resolve(res);
                    }
                }

                @Override
                public void onDisconnected(@NonNull CameraDevice camera) {
                    camLock.release();
                    camera.close();
                    cameraDevice = null;
                }

                @Override
                public void onError(@NonNull CameraDevice camera, int error) {
                    camLock.release();
                    camera.close();
                    cameraDevice = null;
                    if (startCall != null) startCall.reject("Camera error " + error);
                }
            }, bgHandler);
        } catch (SecurityException se) {
            camLock.release();
            if (startCall != null) startCall.reject("Camera permission denied");
        } catch (Exception ex) {
            camLock.release();
            if (startCall != null) startCall.reject(ex.getMessage());
        }
    }

    private void startPreviewSession() {
        if (cameraDevice == null || textureView == null) return;
        if (!textureView.isAvailable()) {
            textureView.setSurfaceTextureListener(new TextureView.SurfaceTextureListener() {
                @Override
                public void onSurfaceTextureAvailable(@NonNull SurfaceTexture surface, int width, int height) {
                    configureTextureTransform();
                    startPreviewSession();
                }

                @Override public void onSurfaceTextureSizeChanged(@NonNull SurfaceTexture surface, int w, int h) { configureTextureTransform(); }
                @Override public boolean onSurfaceTextureDestroyed(@NonNull SurfaceTexture surface) { return true; }
                @Override public void onSurfaceTextureUpdated(@NonNull SurfaceTexture surface) {}
            });
            return;
        }
        try {
            closeSessionOnly();
            SurfaceTexture st = textureView.getSurfaceTexture();
            st.setDefaultBufferSize(previewSize.getWidth(), previewSize.getHeight());
            Surface prevSurface = new Surface(st);

            previewBuilder = cameraDevice.createCaptureRequest(CameraDevice.TEMPLATE_PREVIEW);
            previewBuilder.addTarget(prevSurface);
            applyRequestSettings(previewBuilder, false);

            List<Surface> targets = Arrays.asList(prevSurface, imageReader.getSurface());
            cameraDevice.createCaptureSession(targets, new CameraCaptureSession.StateCallback() {
                @Override
                public void onConfigured(@NonNull CameraCaptureSession session) {
                    captureSession = session;
                    updateRepeatingPreview();
                    getActivity().runOnUiThread(() -> configureTextureTransform());
                }

                @Override public void onConfigureFailed(@NonNull CameraCaptureSession session) {}
            }, bgHandler);
        } catch (Exception ignored) {}
    }

    private void applyRequestSettings(CaptureRequest.Builder b, boolean isStillCapture) {
        b.set(CaptureRequest.CONTROL_AF_MODE, CaptureRequest.CONTROL_AF_MODE_CONTINUOUS_PICTURE);
        if (sensorActiveArray != null && currentZoom > 1.01f) {
            float z = Math.min(maxHardwareZoom, Math.max(1.0f, currentZoom));
            int cx = sensorActiveArray.centerX();
            int cy = sensorActiveArray.centerY();
            int hw = Math.round((sensorActiveArray.width() / z) / 2f);
            int hh = Math.round((sensorActiveArray.height() / z) / 2f);
            b.set(CaptureRequest.SCALER_CROP_REGION, new Rect(cx - hw, cy - hh, cx + hw, cy + hh));
        } else if (sensorActiveArray != null) {
            b.set(CaptureRequest.SCALER_CROP_REGION, sensorActiveArray);
        }

        if ("on".equals(currentFlash)) {
            if (!isStillCapture && ("VIDEO".equals(currentMode) || "VIDEO NOTE".equals(currentMode))) {
                b.set(CaptureRequest.CONTROL_AE_MODE, CaptureRequest.CONTROL_AE_MODE_ON);
                b.set(CaptureRequest.FLASH_MODE, CaptureRequest.FLASH_MODE_TORCH);
            } else {
                b.set(CaptureRequest.CONTROL_AE_MODE, CaptureRequest.CONTROL_AE_MODE_ON_ALWAYS_FLASH);
                b.set(CaptureRequest.FLASH_MODE, CaptureRequest.FLASH_MODE_SINGLE);
            }
        } else if ("auto".equals(currentFlash)) {
            b.set(CaptureRequest.CONTROL_AE_MODE, CaptureRequest.CONTROL_AE_MODE_ON_AUTO_FLASH);
        } else {
            b.set(CaptureRequest.CONTROL_AE_MODE, CaptureRequest.CONTROL_AE_MODE_ON);
            b.set(CaptureRequest.FLASH_MODE, CaptureRequest.FLASH_MODE_OFF);
        }
    }

    private void updateRepeatingPreview() {
        if (captureSession == null || previewBuilder == null) return;
        try {
            applyRequestSettings(previewBuilder, false);
            captureSession.setRepeatingRequest(previewBuilder.build(), null, bgHandler);
        } catch (Exception ignored) {}
    }

    private void closeSessionOnly() {
        if (captureSession != null) {
            try { captureSession.close(); } catch (Exception ignored) {}
            captureSession = null;
        }
    }

    private void closeCameraInternal() {
        try {
            camLock.acquire();
            isRecording = false;
            closeSessionOnly();
            if (mediaRecorder != null) {
                try { mediaRecorder.reset(); mediaRecorder.release(); } catch (Exception ignored) {}
                mediaRecorder = null;
            }
            if (cameraDevice != null) {
                cameraDevice.close();
                cameraDevice = null;
            }
            if (imageReader != null) {
                imageReader.close();
                imageReader = null;
            }
        } catch (Exception ignored) {
        } finally {
            camLock.release();
        }
    }

    @PluginMethod
    public void start(PluginCall call) {
        currentFacing = call.getString("facing", "environment");
        currentMode = call.getString("mode", "PHOTO");
        currentFlash = call.getString("flashMode", "off");
        currentZoom = call.getDouble("zoom", 1.0).floatValue();
        isVideoNoteCircle = "VIDEO NOTE".equals(currentMode);
        cornerRadiusDp = call.getDouble("cornerRadius", 22.0).floatValue();
        frameX = call.getDouble("x", 0.0).floatValue();
        frameY = call.getDouble("y", 0.0).floatValue();
        frameW = call.getDouble("width", 0.0).floatValue();
        frameH = call.getDouble("height", 0.0).floatValue();

        if (getPermissionState("camAudio") != PermissionState.GRANTED) {
            requestPermissionForAlias("camAudio", call, "camPermCallback");
            return;
        }
        setWebViewTransparent(true);
        ensurePreviewViews();
        openSelectedCamera(call);
    }

    @PermissionCallback
    private void camPermCallback(PluginCall call) {
        if (getPermissionState("camAudio") == PermissionState.GRANTED) {
            setWebViewTransparent(true);
            ensurePreviewViews();
            openSelectedCamera(call);
        } else {
            call.reject("Camera permission denied");
        }
    }

    @PluginMethod
    public void updateFrame(PluginCall call) {
        cornerRadiusDp = call.getDouble("cornerRadius", 22.0).floatValue();
        String mode = call.getString("mode");
        if (mode != null) {
            currentMode = mode;
            isVideoNoteCircle = "VIDEO NOTE".equals(mode);
        }
        frameX = call.getDouble("x", (double) frameX).floatValue();
        frameY = call.getDouble("y", (double) frameY).floatValue();
        frameW = call.getDouble("width", (double) frameW).floatValue();
        frameH = call.getDouble("height", (double) frameH).floatValue();
        getActivity().runOnUiThread(this::applyLayoutFrameOnMain);
        call.resolve(new JSObject().put("ok", true));
    }

    @PluginMethod
    public void stop(PluginCall call) {
        closeCameraInternal();
        stopBgThread();
        getActivity().runOnUiThread(() -> {
            if (previewHost != null) {
                if (previewHost.getParent() instanceof ViewGroup) {
                    ((ViewGroup) previewHost.getParent()).removeView(previewHost);
                }
                previewHost = null;
                textureView = null;
            }
            setWebViewTransparent(false);
            call.resolve(new JSObject().put("stopped", true));
        });
    }

    @PluginMethod
    public void flip(PluginCall call) {
        currentFacing = call.getString("facing", "environment".equals(currentFacing) ? "user" : "environment");
        currentZoom = 1.0f;
        closeCameraInternal();
        openSelectedCamera(call);
    }

    @PluginMethod
    public void setZoom(PluginCall call) {
        currentZoom = call.getDouble("zoom", 1.0).floatValue();
        updateRepeatingPreview();
        call.resolve(new JSObject().put("zoom", currentZoom));
    }

    @PluginMethod
    public void setFlashMode(PluginCall call) {
        currentFlash = call.getString("flashMode", "off");
        updateRepeatingPreview();
        call.resolve(new JSObject().put("flashMode", currentFlash));
    }

    @PluginMethod
    public void setMode(PluginCall call) {
        currentMode = call.getString("mode", "PHOTO");
        isVideoNoteCircle = "VIDEO NOTE".equals(currentMode);
        updateRepeatingPreview();
        getActivity().runOnUiThread(this::applyLayoutFrameOnMain);
        call.resolve(new JSObject().put("mode", currentMode));
    }

    @PluginMethod
    public void focusAt(PluginCall call) {
        if (captureSession == null || previewBuilder == null || sensorActiveArray == null) {
            call.resolve(new JSObject().put("ok", false));
            return;
        }
        try {
            double nx = Math.max(0.0, Math.min(1.0, call.getDouble("x", 0.5)));
            double ny = Math.max(0.0, Math.min(1.0, call.getDouble("y", 0.5)));
            int rw = sensorActiveArray.width();
            int rh = sensorActiveArray.height();
            int fx = sensorActiveArray.left + (int) Math.round(ny * rw);
            int fy = sensorActiveArray.top + (int) Math.round((1.0 - nx) * rh);
            MeteringRectangle mr = new MeteringRectangle(
                Math.max(0, fx - 120),
                Math.max(0, fy - 120),
                240,
                240,
                MeteringRectangle.METERING_WEIGHT_MAX - 1
            );
            previewBuilder.set(CaptureRequest.CONTROL_AF_REGIONS, new MeteringRectangle[] { mr });
            previewBuilder.set(CaptureRequest.CONTROL_AE_REGIONS, new MeteringRectangle[] { mr });
            previewBuilder.set(CaptureRequest.CONTROL_AF_MODE, CaptureRequest.CONTROL_AF_MODE_AUTO);
            previewBuilder.set(CaptureRequest.CONTROL_AF_TRIGGER, CaptureRequest.CONTROL_AF_TRIGGER_START);
            captureSession.capture(previewBuilder.build(), null, bgHandler);
            previewBuilder.set(CaptureRequest.CONTROL_AF_TRIGGER, CaptureRequest.CONTROL_AF_TRIGGER_IDLE);
            updateRepeatingPreview();
        } catch (Exception ignored) {}
        call.resolve(new JSObject().put("ok", true));
    }

    @PluginMethod
    public void capturePhoto(PluginCall call) {
        if (cameraDevice == null || captureSession == null || imageReader == null) {
            call.reject("Camera not ready");
            return;
        }
        try {
            final CaptureRequest.Builder capBuilder = cameraDevice.createCaptureRequest(CameraDevice.TEMPLATE_STILL_CAPTURE);
            capBuilder.addTarget(imageReader.getSurface());
            applyRequestSettings(capBuilder, true);
            int jpegOrientation = "user".equals(currentFacing) ? ((sensorOrientation + 180) % 360) : sensorOrientation;
            if ("user".equals(currentFacing) && sensorOrientation == 270) jpegOrientation = 270;
            capBuilder.set(CaptureRequest.JPEG_ORIENTATION, jpegOrientation);

            imageReader.setOnImageAvailableListener((reader) -> {
                try (Image img = reader.acquireLatestImage()) {
                    if (img == null) return;
                    ByteBuffer buf = img.getPlanes()[0].getBuffer();
                    byte[] bytes = new byte[buf.remaining()];
                    buf.get(bytes);
                    reader.setOnImageAvailableListener(null, null);

                    Bitmap bmp = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
                    if (bmp == null) {
                        call.reject("Could not decode photo");
                        return;
                    }
                    int orientation = ExifInterface.ORIENTATION_NORMAL;
                    try {
                        orientation = new ExifInterface(new ByteArrayInputStream(bytes))
                            .getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL);
                    } catch (Exception ignored) {}

                    Matrix m = new Matrix();
                    if (orientation == ExifInterface.ORIENTATION_ROTATE_90) m.postRotate(90);
                    else if (orientation == ExifInterface.ORIENTATION_ROTATE_180) m.postRotate(180);
                    else if (orientation == ExifInterface.ORIENTATION_ROTATE_270) m.postRotate(270);
                    else if (bmp.getWidth() > bmp.getHeight()) {
                        m.postRotate("user".equals(currentFacing) ? 270 : 90);
                    }
                    if ("user".equals(currentFacing)) {
                        m.postScale(-1, 1);
                    }
                    Bitmap out = Bitmap.createBitmap(bmp, 0, 0, bmp.getWidth(), bmp.getHeight(), m, true);
                    if (out != bmp) bmp.recycle();

                    int maxDim = 1440;
                    if (Math.max(out.getWidth(), out.getHeight()) > maxDim) {
                        float sc = maxDim / (float) Math.max(out.getWidth(), out.getHeight());
                        Bitmap scaled = Bitmap.createScaledBitmap(out, Math.round(out.getWidth() * sc), Math.round(out.getHeight() * sc), true);
                        out.recycle();
                        out = scaled;
                    }
                    ByteArrayOutputStream baos = new ByteArrayOutputStream();
                    out.compress(Bitmap.CompressFormat.JPEG, 90, baos);
                    out.recycle();
                    byte[] jpg = baos.toByteArray();
                    String b64 = Base64.encodeToString(jpg, Base64.NO_WRAP);
                    call.resolve(
                        new JSObject()
                            .put("dataUrl", "data:image/jpeg;base64," + b64)
                            .put("sizeLabel", String.format("%.1f KB", jpg.length / 1024.0))
                    );
                } catch (Exception ex) {
                    call.reject(ex.getMessage());
                }
            }, bgHandler);

            captureSession.capture(capBuilder.build(), new CameraCaptureSession.CaptureCallback() {
                @Override
                public void onCaptureCompleted(@NonNull CameraCaptureSession s, @NonNull CaptureRequest r, @NonNull TotalCaptureResult res) {
                    updateRepeatingPreview();
                }
            }, bgHandler);
        } catch (Exception ex) {
            call.reject(ex.getMessage());
        }
    }

    @PluginMethod
    public void startRecording(PluginCall call) {
        if (cameraDevice == null || textureView == null || !textureView.isAvailable()) {
            call.reject("Camera not ready");
            return;
        }
        if (isRecording) {
            call.resolve(new JSObject().put("recording", true));
            return;
        }
        try {
            closeSessionOnly();
            activeVideoFile = new File(getContext().getCacheDir(), "hussh_cam_" + System.currentTimeMillis() + ".mp4");
            if (activeVideoFile.exists()) activeVideoFile.delete();

            mediaRecorder = Build.VERSION.SDK_INT >= 31 ? new MediaRecorder(getContext()) : new MediaRecorder();
            mediaRecorder.setAudioSource(MediaRecorder.AudioSource.MIC);
            mediaRecorder.setVideoSource(MediaRecorder.VideoSource.SURFACE);
            mediaRecorder.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
            mediaRecorder.setOutputFile(activeVideoFile.getAbsolutePath());
            mediaRecorder.setVideoEncodingBitRate(1800000);
            mediaRecorder.setVideoFrameRate(30);
            int vw = Math.min(960, previewSize.getWidth());
            int vh = Math.round(vw * 3f / 4f);
            mediaRecorder.setVideoSize(vw, vh);
            mediaRecorder.setVideoEncoder(MediaRecorder.VideoEncoder.H264);
            mediaRecorder.setAudioEncoder(MediaRecorder.AudioEncoder.AAC);
            mediaRecorder.setAudioEncodingBitRate(64000);
            mediaRecorder.setAudioSamplingRate(44100);
            mediaRecorder.setOrientationHint(sensorOrientation);
            mediaRecorder.prepare();

            SurfaceTexture st = textureView.getSurfaceTexture();
            st.setDefaultBufferSize(previewSize.getWidth(), previewSize.getHeight());
            Surface prevSurface = new Surface(st);
            Surface recSurface = mediaRecorder.getSurface();

            previewBuilder = cameraDevice.createCaptureRequest(CameraDevice.TEMPLATE_RECORD);
            previewBuilder.addTarget(prevSurface);
            previewBuilder.addTarget(recSurface);
            applyRequestSettings(previewBuilder, false);

            cameraDevice.createCaptureSession(Arrays.asList(prevSurface, recSurface), new CameraCaptureSession.StateCallback() {
                @Override
                public void onConfigured(@NonNull CameraCaptureSession session) {
                    captureSession = session;
                    updateRepeatingPreview();
                    try {
                        mediaRecorder.start();
                        isRecording = true;
                        recStartMs = System.currentTimeMillis();
                        call.resolve(new JSObject().put("recording", true));
                    } catch (Exception ex) {
                        call.reject(ex.getMessage());
                    }
                }

                @Override
                public void onConfigureFailed(@NonNull CameraCaptureSession session) {
                    call.reject("Could not configure video recording session");
                }
            }, bgHandler);
        } catch (Exception ex) {
            call.reject(ex.getMessage());
        }
    }

    @PluginMethod
    public void stopRecording(PluginCall call) {
        if (!isRecording || mediaRecorder == null) {
            call.reject("Not recording");
            return;
        }
        isRecording = false;
        int durSec = Math.max(1, (int) Math.round((System.currentTimeMillis() - recStartMs) / 1000.0));
        try {
            mediaRecorder.stop();
        } catch (Exception ignored) {}
        try {
            mediaRecorder.reset();
            mediaRecorder.release();
        } catch (Exception ignored) {}
        mediaRecorder = null;

        if ("on".equals(currentFlash)) {
            currentFlash = "off";
        }
        startPreviewSession();

        try {
            if (activeVideoFile == null || !activeVideoFile.exists() || activeVideoFile.length() == 0) {
                call.reject("Empty video recording");
                return;
            }
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            try (FileInputStream fis = new FileInputStream(activeVideoFile)) {
                byte[] buf = new byte[16384];
                int n;
                while ((n = fis.read(buf)) != -1) {
                    baos.write(buf, 0, n);
                }
            }
            activeVideoFile.delete();
            byte[] bytes = baos.toByteArray();
            call.resolve(
                new JSObject()
                    .put("dataUrl", "data:video/mp4;base64," + Base64.encodeToString(bytes, Base64.NO_WRAP))
                    .put("durationSec", durSec)
                    .put("sizeLabel", String.format("%.2f MB", bytes.length / (1024.0 * 1024.0)))
            );
        } catch (Exception ex) {
            call.reject(ex.getMessage());
        }
    }
}
