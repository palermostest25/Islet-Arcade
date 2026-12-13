package games.islet;

import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.hardware.input.InputManager;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;

public class MainActivity extends Activity implements InputManager.InputDeviceListener {
    private WebView game;
    private int controller = -1;
    private int buttons;
    private final float[] axes = new float[8];

    private void sendController() {
        game.evaluateJavascript("window.isletPad?.(" + buttons + "," + java.util.Arrays.toString(axes) + ")", null);
    }

    @Override public boolean dispatchGenericMotionEvent(MotionEvent event) {
        if (!event.isFromSource(InputDevice.SOURCE_JOYSTICK) || event.getAction() != MotionEvent.ACTION_MOVE)
            return super.dispatchGenericMotionEvent(event);
        controller = event.getDeviceId();
        axes[0] = event.getAxisValue(MotionEvent.AXIS_X);
        axes[1] = event.getAxisValue(MotionEvent.AXIS_Y);
        axes[2] = event.getAxisValue(MotionEvent.AXIS_Z);
        axes[3] = event.getAxisValue(MotionEvent.AXIS_RZ);
        axes[4] = Math.max(event.getAxisValue(MotionEvent.AXIS_LTRIGGER), event.getAxisValue(MotionEvent.AXIS_BRAKE));
        axes[5] = Math.max(event.getAxisValue(MotionEvent.AXIS_RTRIGGER), event.getAxisValue(MotionEvent.AXIS_GAS));
        axes[6] = event.getAxisValue(MotionEvent.AXIS_HAT_X);
        axes[7] = event.getAxisValue(MotionEvent.AXIS_HAT_Y);
        sendController();
        return true;
    }

    @Override public boolean dispatchKeyEvent(KeyEvent event) {
        if (!event.isFromSource(InputDevice.SOURCE_GAMEPAD) && !event.isFromSource(InputDevice.SOURCE_JOYSTICK))
            return super.dispatchKeyEvent(event);
        int index;
        switch (event.getKeyCode()) {
            case KeyEvent.KEYCODE_BUTTON_A: index = 0; break;
            case KeyEvent.KEYCODE_BUTTON_B: index = 1; break;
            case KeyEvent.KEYCODE_BUTTON_X: index = 2; break;
            case KeyEvent.KEYCODE_BUTTON_Y: index = 3; break;
            case KeyEvent.KEYCODE_BUTTON_L1: index = 4; break;
            case KeyEvent.KEYCODE_BUTTON_R1: index = 5; break;
            case KeyEvent.KEYCODE_BUTTON_L2: index = 6; break;
            case KeyEvent.KEYCODE_BUTTON_R2: index = 7; break;
            case KeyEvent.KEYCODE_BUTTON_START: index = 9; break;
            case KeyEvent.KEYCODE_BUTTON_THUMBR: index = 11; break;
            case KeyEvent.KEYCODE_DPAD_UP: index = 12; break;
            case KeyEvent.KEYCODE_DPAD_DOWN: index = 13; break;
            case KeyEvent.KEYCODE_DPAD_LEFT: index = 14; break;
            case KeyEvent.KEYCODE_DPAD_RIGHT: index = 15; break;
            default: return super.dispatchKeyEvent(event);
        }
        controller = event.getDeviceId();
        if (event.getAction() == KeyEvent.ACTION_DOWN) buttons |= 1 << index;
        else buttons &= ~(1 << index);
        if (event.getRepeatCount() == 0) sendController();
        return true;
    }

    @Override public void onInputDeviceAdded(int id) {}
    @Override public void onInputDeviceChanged(int id) {}
    @Override public void onInputDeviceRemoved(int id) {
        if (controller != id) return;
        controller = -1;
        buttons = 0;
        java.util.Arrays.fill(axes, 0);
        game.evaluateJavascript("window.isletPad?.(null)", null);
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        game = new WebView(this);
        game.getSettings().setJavaScriptEnabled(true);
        game.getSettings().setDomStorageEnabled(true);
        game.getSettings().setAllowFileAccess(false);
        game.getSettings().setAllowContentAccess(false);
        game.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return true;
            }
        });
        setContentView(game);
        game.loadUrl("file:///android_asset/index.html");
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) game.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY |
            View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN);
    }

    @Override protected void onPause() {
        getSystemService(InputManager.class).unregisterInputDeviceListener(this);
        onInputDeviceRemoved(controller);
        game.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        getSystemService(InputManager.class).registerInputDeviceListener(this, null);
        game.onResume();
    }
}
