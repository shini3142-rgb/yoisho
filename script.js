// script.js
// グローバル initMap（APIのcallbackと一致）
window.initMap = function () {

  // ---------------------------
  // 設定（編集する箇所）
  // ---------------------------
  // 伊能図画像（プロジェクト内 images/ に置く）
  const edoMapImageUrl = "images/edo_map.jpg"; // ← 差し替えてください

  // スポット一覧（必要に応じて lat/lng, title, page, desc, image を編集）
  const spots = [
    { id:1, title:"江戸（日本橋）", position:{lat:35.68239, lng:139.767125}, page:"pages/spot-1.html", desc:"江戸出発点", image:"images/spot1.jpg" },
    { id:2, title:"関宿", position:{lat:34.8516, lng:136.4003}, page:"pages/spot-2.html", desc:"関宿の説明", image:"images/spot2.jpg" },
    { id:3, title:"小田原宿", position:{lat:35.250589, lng:139.158905}, page:"pages/spot-3.html", desc:"小田原宿", image:"images/spot3.jpg" },
    { id:4, title:"三島宿", position:{lat:35.12019, lng:138.9176}, page:"pages/spot-4.html", desc:"三島宿", image:"images/spot4.jpg" },
    { id:5, title:"伊勢神宮（内宮）", position:{lat:34.45533, lng:136.72527}, page:"pages/spot-5.html", desc:"伊勢神宮 内宮", image:"images/spot5.jpg" }
  ];

  // アニメ用の経路（緯度経度配列） — 簡易サンプル。実際の経路は細かく設定すると良い
  const walkerPath = spots.map(s => s.position); // 弥次・喜多（徒歩） — スポットをつなぐ
  const trainPath = [
    // 簡単な東海道軌跡（例：伊勢→東京の主要座標を入れる）
    {lat:34.45533, lng:136.72527},
    {lat:34.9, lng:137.5},
    {lat:35.25, lng:138.5},
    {lat:35.68, lng:139.76}
  ];

  // ---------------------------
  // マップ生成
  // ---------------------------
  const initialCenter = { lat: 35.1, lng: 138.3 };
  const map = new google.maps.Map(document.getElementById("map"), {
    center: initialCenter,
    zoom: 7,
    mapTypeControl: false,
    streetViewControl: false,
  });

  // 1つの InfoWindow を共有して使う（簡潔にする）
  const infoWindow = new google.maps.InfoWindow();

  // ---------------------------
  // マーカー追加（クリックすると説明ページへ）
  // ---------------------------
  const markers = [];
  spots.forEach(spot => {
    const marker = new google.maps.Marker({
      position: spot.position,
      map,
      title: spot.title,
    });

    marker.addListener("click", () => {
      // InfoWindowを簡単に出す（説明+リンク）
      const html = `
        <div style="max-width:240px">
          <h3 style="margin:0 0 6px 0">${spot.title}</h3>
          <p style="margin:0 0 6px 0;font-size:13px;">${spot.desc}</p>
          <a href="${spot.page}" target="_blank" rel="noopener">詳しい説明へ（新しいタブ）</a>
        </div>
      `;
      infoWindow.setContent(html);
      infoWindow.open(map, marker);
    });

    markers.push(marker);
  });

  // ---------------------------
  // 伊能図を GroundOverlay（地理座標を指定して画像を乗せる）
  // ---------------------------
  // ここで imageOverlayBounds を決める必要があります。
  // これは edo_map.jpg の地理的範囲（南西と北東の緯度経度）を設定する値です。
  // デフォルトは日本本州の概算。必要なら調整してください。
  const imageOverlayBounds = {
    // 南西（左下）緯度経度
    south: 30.0,
    west: 129.0,
    // 北東（右上）緯度経度
    north: 38.8,
    east: 143.5
  };

  const edoOverlay = new google.maps.GroundOverlay(
    edoMapImageUrl,
    imageOverlayBounds
  );

  // 最初は非表示
  // edoOverlay.setMap(map) で表示、null で非表示にできます
  let edoVisible = false;

  // ---------------------------
  // ブレンド（スライダー）で overlay の不透明度を切り替え
  // ---------------------------
  // Google Maps の GroundOverlay は直接 opacity を制御する API がないため
  // ここでは「overlay を含む Map 上の div を上に重ねる」方法を使う代替案にします。
  // より簡単に実現するために GroundOverlay をそのまま使い、opacity制御は
  // CSS を使った別要素（map overlay div）で行います。

  // create overlay div that covers map (position absolute)
  const mapContainer = document.getElementById("map");
  const overlayDiv = document.createElement("div");
  overlayDiv.style.position = "absolute";
  overlayDiv.style.left = "0";
  overlayDiv.style.top = "0";
  overlayDiv.style.width = "100%";
  overlayDiv.style.height = "100%";
  overlayDiv.style.pointerEvents = "none"; // map 操作を妨げない
  overlayDiv.style.zIndex = "10";
  // background image set to edoMapImageUrl and position via CSS won't georeference,
  // but we'll show the overlay with same bounds by creating a static image stretched —
  // Better: use google.maps.GroundOverlay for georeferenced image and also add a div for opacity.
  // To keep georeference, we add the GroundOverlay AND overlayDiv with a transparent bg used to show/hide via opacity.
  overlayDiv.style.backgroundImage = `url(${edoMapImageUrl})`;
  overlayDiv.style.backgroundSize = "cover";
  overlayDiv.style.opacity = "0"; // start hidden
  mapContainer.appendChild(overlayDiv);

  // Also add the GroundOverlay to map (so it's georeferenced)
  // But since we can't control its opacity via API, we'll primarily rely on overlayDiv for visual blending.
  edoOverlay.setMap(map);

  // Slider
  const slider = document.getElementById("blendSlider");
  slider.addEventListener("input", () => {
    // value 0 -> overlay hidden (現代地図), 100 -> overlay fully visible (江戸図)
    const v = Number(slider.value);
    overlayDiv.style.opacity = (v / 100).toString();
  });

  // Toggle button (full toggle)
  const toggleModeBtn = document.getElementById("toggleModeBtn");
  toggleModeBtn.addEventListener("click", () => {
    // toggle edoVisible and set slider accordingly
    edoVisible = !edoVisible;
    slider.value = edoVisible ? 100 : 0;
    overlayDiv.style.opacity = edoVisible ? "1" : "0";
  });

  // ---------------------------
  // アニメーション：人形アイコンを path に沿って動かす
  // ---------------------------
  // ユーザー提供のアイコン画像パス（images/ に設置）
  const walkerIconUrl = "images/walker_icon.png"; // 歩行用のアイコン画像
  const trainIconUrl = "images/train_icon.png";   // 電車用のアイコン画像

  let walkerMarker = null;
  let trainMarker = null;
  let walkerInterval = null;
  let trainInterval = null;

  function animateAlongPath(path, marker, speedMs = 500, loop = false) {
    // path: array of {lat,lng}
    if (!path || path.length === 0) return null;
    let i = 0;
    marker.setPosition(path[0]);
    return setInterval(() => {
      i++;
      if (i >= path.length) {
        if (loop) { i = 0; }
        else {
          clearInterval(this);
          return;
        }
      }
      marker.setPosition(path[i]);
      // optionally pan map to marker
      // map.panTo(path[i]);
    }, speedMs);
  }

  // Start walker animation
  document.getElementById("startWalkerBtn").addEventListener("click", () => {
    // stop if already running
    if (walkerInterval) { clearInterval(walkerInterval); walkerInterval = null; }
    if (!walkerMarker) {
      walkerMarker = new google.maps.Marker({
        position: walkerPath[0],
        map,
        icon: { url: walkerIconUrl, scaledSize: new google.maps.Size(48,48) },
        title: "弥次・喜多（徒歩）"
      });
    }
    // small step interpolation: you could interpolate between path points for smoothness
    // here we just step each point per tick
    walkerInterval = animateAlongPath(walkerPath, walkerMarker, 800, false);
  });

  // Start train animation
  document.getElementById("startTrainBtn").addEventListener("click", () => {
    if (trainInterval) { clearInterval(trainInterval); trainInterval = null; }
    if (!trainMarker) {
      trainMarker = new google.maps.Marker({
        position: trainPath[0],
        map,
        icon: { url: trainIconUrl, scaledSize: new google.maps.Size(48,48) },
        title: "僕たち（電車）"
      });
    }
    trainInterval = animateAlongPath(trainPath, trainMarker, 1000, false);
  });

  // ---------------------------
  // ヒント：マップの表示範囲をスポットに合わせる
  // ---------------------------
  const bounds = new google.maps.LatLngBounds();
  spots.forEach(s => bounds.extend(s.position));
  map.fitBounds(bounds);
};
