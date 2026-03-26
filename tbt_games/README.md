# Othello App (Rails + JavaScript + Docker)

CPU 対戦のオセロです。  
プレイヤーは黒、CPU は白で、CPU は毎ターン「置ける場所からランダム」で着手します。  
盤面状態は DB に保存されるため、ページをリロードしても続きから再開できます。

## 起動方法 (Docker)

```bash
docker compose up --build
```

起動後に [http://localhost:3000](http://localhost:3000) を開いてください。

## 仕様

- Rails + JavaScript で実装
- 8x8 のオセロ盤
- 置ける場所のヒント表示
- CPU は合法手からランダム選択
- 状態を SQLite に保存（リロード後も保持）
- リセットボタンで初期配置へ戻す
