/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-7a871610'], (function (workbox) { 'use strict';

  workbox.setCacheNameDetails({
    prefix: "bomb-busters-assistant-2026"
  });
  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "6179a6b52c7f4384a80f2bbad9ad5c1d"
  }, {
    "url": "pwa-512x512.png",
    "revision": "88790b9f8ce4490942a98f4b320cad4d"
  }, {
    "url": "pwa-192x192.png",
    "revision": "9218eb77a59cde496d1ae7f893e09029"
  }, {
    "url": "index.html",
    "revision": "463a0e09fbb6c9a1690b9d9a454e131a"
  }, {
    "url": "icon.svg",
    "revision": "bee7fbfdfdbef15bb0b9245362d367bf"
  }, {
    "url": "icon-maskable.svg",
    "revision": "dbb0eada9997d293adf1e59d4c276f79"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "f92349ae30531c758092429870d98e3c"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/index-CO8gRJKU.css",
    "revision": null
  }, {
    "url": "assets/index-BTlL5olj.js",
    "revision": null
  }, {
    "url": ".nojekyll",
    "revision": "d41d8cd98f00b204e9800998ecf8427e"
  }, {
    "url": "pwa-192x192.png",
    "revision": "9218eb77a59cde496d1ae7f893e09029"
  }, {
    "url": "pwa-512x512.png",
    "revision": "88790b9f8ce4490942a98f4b320cad4d"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "6179a6b52c7f4384a80f2bbad9ad5c1d"
  }, {
    "url": "manifest.webmanifest",
    "revision": "73a3dce07aea0f9d190791d25f3d94b0"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/\.mp3$/i, new workbox.CacheFirst({
    "cacheName": "bb2026-audio-cache",
    plugins: [new workbox.RangeRequestsPlugin(), new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "bb2026-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 20,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
