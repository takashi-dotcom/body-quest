# 技術・保存・PWA要件
## 構造
静的 HTML/CSS/JavaScript（ES modulesを推奨、依存なし）。JSONは data/ を相対パスで読み、GitHub Pagesのサブパスを想定。ファイル構造は実装担当に委任。ロジック（純粋関数）/保存/表示/データを分離。外部CDN・分析・追跡・API・クラウド保存なし。HTML描画は textContent 等でユーザー入力をエスケープ。公開設定は別途承認。
## 保存契約（schemaVersion 1）
localStorage キーは balance.storage.key。JSONオブジェクト:
- schemaVersion:1, designVersion:"0.1.0", revision:非負整数, updatedAt: ISO時刻
- player:{name, xp, gold, seals, sp, stats:{STR,VIT,NUT,REC,WIS,EXPLORE}, inventory:{itemId:整数}, equipment:{weapon,armor,accessory}, skills:[skillId]}。初期値はbalance。Lv/戦闘能力は導出値として保存不要。名前最大40文字、空白は旅人。
- journal:[{id,questId,localDay,createdAt,rewarded,fun?,effort?,note?}]。idは一意、noteは最大280文字、任意の評点は整数1〜5。日次付与済み判定はjournalから集計。ただし最大履歴2000件を超えたら古い日付から整理し、当日付与済ログは保持する。過去の総EXP等は減らさない。履歴は端末内のみ。記録は任意。
- progress:{tutorialSeen,clearedNodeIds:[],clearedAreaIds:[],repeatCount:整数,active:null|{runId,areaId,nodeId|null,type:"normal"|"boss"|"repeat"|"practice",eventId|null,enemyId|null,chosenLootId|null,stage,choiceId|null,battle:null|{turn,playerHp,playerMp,enemyHp,inventoryBefore,inventoryWorking,log},result:null|{outcome,granted}}}。stageは event/choice/battle/result の列挙。抽選は入場時一度、勝利時抽選は確定と報酬付与を同一更新で実行。result.granted=true の状態を再処理しない。練習戦は通常探索中に開始しない。
- settings:{reducedMotion:boolean,autoBattle:boolean}。
## 状態・原子性
全報酬と印の消費、状態更新を、新しい状態のコピーを検証してlocalStorageへ1回書いた後に画面反映。二重タップ防止。戦闘はターン単位でHP/MP/敵HPと暫定在庫を保存し、勝利のみ在庫を確定する。敗北・撤退・引分は開始時在庫に戻す。未解決進行の再開は追加の印不要。複数タブ編集は revision をチェック、古い状態なら再読込を促し上書きしない。実装可能な範囲で保存失敗を検出し、成功と表示しない。セーブ消失・破損時は初期化を勝手に行わず、復元への導線を出す。
## バックアップ
JSONファイルを端末へ出力（ユーザー操作）。機微情報を含み得るため共有・GitHubへの登録を避ける注意を表示。復元はファイル選択→1MB上限/JSON解析→version/必須型/ID/範囲/論理整合性/文字数チェック→概要確認→現在データのバックアップを提示→明示的な置換承認→原子保存。未知版、不正値・不明ID、重複IDは拒否し既存を保持。整数は非負安全整数（stat≥10、在庫≤99、HP/MP上限以内）。装備所有・枠一致、スキル有効、章の依存、結果と報酬の整合性を検証。印は累計獲得数を超えない。将来的な移行はバージョン別に明示、未知版の独断初期化不可。端末のブラウザデータ消去等でセーブが消える可能性あり、バックアップ推奨。
## 初期化（Ver.0.1.1）
設定画面に追加。対象データの概要と削除範囲を示し、バックアップのダウンロード操作を先に行う。端末への保存完了はアプリで検証できないためユーザーが確認する。最終確認を明示承認した場合だけ、現在のセーブキーに初期値を原子的に書き込む。revisionは更新前から引き継いで加算し、整合性検証と既存の競合チェックを通す。キャンセル、画面移動、ダウンロード開始失敗、別タブによる更新、保存失敗では既存セーブを変更しない。他アプリ・別キー・キャッシュは消さない。セーブ形式と復元互換性は維持。破損データの自動初期化なし。
## PWA
manifestに日本語名、short_name、lang=ja、start_urlとscopeの相対指定、standalone、theme/background color、192px・512pxの独自アイコン（Apple touch iconも用意）を設定。service workerはバージョン付きゲーム資産をキャッシュし、初回オンラインロード後にオフラインで遊べるようにする。HTML/JS/CSS/JSON/アイコンを同一リリースで整合。更新で古いアプリキャッシュのみ削除しlocalStorageを触らない。更新は再起動/確認時に反映、進行中の戦闘を壊さない。キャッシュ失敗・未読込時のエラーを案内。HTTPS配信で実際のインストール確認。配信・オフライン・iPhone Safari/ホーム画面の実機確認は実装後の課題。

