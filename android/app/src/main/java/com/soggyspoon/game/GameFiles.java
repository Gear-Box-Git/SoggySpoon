package com.soggyspoon.game;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceResponse;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.Map;

/** Serves the game's own files to the WebView. Nothing else is ever answered, and the app has no internet permission. */
final class GameFiles {
    /** ".invalid" is reserved and never exists on the internet. The https origin lets fetch() and storage work. */
    static final String HOST = "soggyspoon.invalid", HOME = "https://" + HOST + "/index.html";
    private static final Map<String, String> TYPES = Map.of(
        "html", "text/html", "js", "text/javascript", "css", "text/css", "webp", "image/webp", "png", "image/png",
        "svg", "image/svg+xml", "woff2", "font/woff2", "ogg", "audio/ogg", "json", "application/json");

    private GameFiles() {}

    static WebResourceResponse open(AssetManager assets, Uri uri) {
        String path = uri.getPath();
        if (HOST.equals(uri.getHost()) && path != null && path.length() > 1) {
            String type = TYPES.get(path.substring(path.lastIndexOf('.') + 1));
            try {
                return new WebResourceResponse(type == null ? "application/octet-stream" : type, type != null && (type.startsWith("text/") || type.endsWith("json")) ? "utf-8" : null, assets.open(path.substring(1)));
            } catch (IOException e) { /* not one of ours: fall through to 404 */ }
        }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }
}
