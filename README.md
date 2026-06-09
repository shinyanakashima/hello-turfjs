# hello-turfjs

MapLibre GL JS + Turf.js で、地図上の2点間の距離を計測する静的 Web アプリです。
[参照実装](https://zksdx.org/map/Lab/WebGIS/Turf.js/distance.html) を、`llm-workflows` の
`tech-stack.md` / `deployment-policy.md` の方針に沿って再構成しています。

## 機能

- 地図をクリックして地点A・地点Bを設定し、2点間の距離を表示
- **Turf.js**（球面 / Haversine）と **GeographicLib**（WGS84 楕円体・測地線）の両方で距離を算出
- A→B の方位角を表示
- ベースマップ切替: OpenStreetMap / 地理院 標準地図 / 地理院 衛星写真

## 技術選定

| レイヤ | 採用 | 根拠（preferences） |
| --- | --- | --- |
| フレームワーク | Vanilla TypeScript + Vite | 小規模可視化の第一候補 |
| 地図 | MapLibre GL JS | 地図ライブラリの最優先 |
| 距離計算 | Turf.js + geographiclib-geodesic | 参照実装に準拠 |
| タイル | OSM / 地理院タイル | API キー不要 |
| 依存管理 | npm 同梱（CDN 非依存） | 自己完結・再現性 |
| 開発環境 | Docker Compose / Podman | コンテナ方針 |
| デプロイ | GitHub Pages | 静的な公開フロントエンド |

参照実装からの主な変更点は、CDN 読み込みを npm 同梱に、素の HTML を Vite + TypeScript に
切り替えた点です（preferences の「CDN 非依存・ライブラリ同梱・保守性」方針に合わせた意図的な変更）。

## 開発

```bash
npm install
npm run dev      # http://localhost:5173
```

コンテナで動かす場合:

```bash
docker compose up   # または: podman compose up
```

## ビルド / デプロイ

```bash
npm run build    # dist/ を生成
npm run preview  # ビルド結果をローカル確認
```

`main` ブランチへの push で GitHub Actions が `dist/` を GitHub Pages へ公開します
（リポジトリの Settings → Pages で Source を "GitHub Actions" に設定してください）。
公開 URL: `https://shinyanakashima.github.io/hello-turfjs/`
