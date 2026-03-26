# tbt_games

Rails + JavaScript + Docker で作ったミニゲーム集です。

## できること

- オセロ（CPU対戦）
- まるばつ（CPU対戦）
- テトリス

トップメニュー（`/`）から各ゲームに移動できます。

## 起動方法

```bash
docker compose up --build
```

起動後に [http://localhost:3000](http://localhost:3000) を開いてください。

## オセロ画像の配置先

オセロのコマ画像は以下に配置できます。

- `app/assets/images/othello/black.png`
- `app/assets/images/othello/white.png`

オセロ画面で「画像コマを使う」を切り替えると、画像表示/白黒表示を変更できます。
