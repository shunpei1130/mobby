# マツルモビー公式LINEの接続先

対象は `www.mobby.online/api/matsuru-chat`。通常のモビー公式LINEとタウンのAIは対象外。

| 本番環境の設定 | 会話と写真 | 受信したボイス |
| --- | --- | --- |
| `MATSURU_USE_AI_GATEWAY` 未設定または `0` | OpenAI直結で GPT-6 Luna、reasoning low | OpenAI直結で GPT-Transcribe |
| `MATSURU_USE_AI_GATEWAY=1` | Vercel AI Gateway経由で同じモデルと設定 | Gatewayの文字起こしAPIで同じモデル |

どちらも通常の失敗時は既存のGeminiに切り替える。安全上の拒否は再試行しない。音声返信は両方で廃止済み。Gatewayは呼び出しごとにプロジェクトのOIDCトークンを使い、直結用のキーを送信しない。

## 切り替え前の確認

1. Vercelの対象チームと `mobby` プロジェクト、OIDCの利用可否を確認する。購入はチーム全体に影響し、月間無料枠が終了する。決済前に金額と条件を確認する。
2. `node tools/test-matsuru-gateway.mjs`、`node tools/test-matsuru-chat.mjs`、`node tools/test-matsuru-media.mjs` で両経路を模擬テストする。
3. 本番設定を変える前に、テスト環境で `MATSURU_USE_AI_GATEWAY=1` を指定し、架空の入力で `generateOpenAITurn` と `openAITranscript` を直接確認する。Gemini代替での成功をLunaの成功として扱わない。Lunaで403が出る間は切り替えない。

## 本番と復旧

動作確認後、切り替え用のコードをmainに反映する。該当プロジェクトのProductionだけに環境変数を設定して再デプロイする。LINEに対しては署名なしのPOSTが401、廃止した `/api/matsuru-voice` が404となることを確認する。動作ログはモデル名と結果だけを確認し、会話内容や認証情報を記録しない。

切り戻す場合は `MATSURU_OPENAI_API_KEY` と直結側の残高を確認し、フラグを `0` にして再デプロイする。接続先を戻しても無料クレジットは復活しない。
