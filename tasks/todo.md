# Refactor / Debt Paydown — A+B+C

> 2024-12 の `CODE_REVIEW_REPORT.md` は陳腐化（critical の大半は修正済み）。
> 以下は 2026-06-01 時点の現コードに対する実残存負債。
> 方針: behavior-preserving。各フェーズで `npx tsc --noEmit` + `npx next build` で検証。

## Phase A — クイックウィン（安全・検証可能）✅ 完了（tsc + build 通過）
- [x] A1. embed/inputSpotlight.ts: `createSafeRegex`（try/catch + 長さ上限）
- [x] A2. src/app/editor/[id]/page.tsx: message ハンドラに origin 検証
- [x] A3. BlockEditor.tsx: 画像アップロードに size(2MB)/MIME 検証
- [x] A4. customDocTypes.ts / previewStorage.ts: JSON.parse 後の shape 検証
- [x] A5. docs/archive/ へ stale doc 退避、claude.md→CLAUDE.md、AGENTS.md をポインタ化
- [x] A6. ESLint(next/core-web-vitals + @typescript-eslint) 導入 + `npm run lint`

## Phase B — 型統合 ✅ 完了（tsc + tsup + build 通過）
- [x] B. `common/scenario.ts` を単一ソース化。src は色クラスマップ、embed は DocumentPreviewBlock を追加で再エクスポート。dead な 'spotlight' 型を全除去。

## Phase C — 大規模リファクタ（behavior-preserving）✅ 完了
- [x] C1. editorStore.ts: 重複コミット処理を commitBlocks / commitBlocksNoHistory に集約（物理スライス分割は cohesive store には過剰と判断）
- [x] C2. BlockEditor.tsx(700→38) を block-editors/*.tsx に分割。dead code(TYPE_EMOJI/blockLabel/nextOptions)除去。img 警告も理由付き disable で解消
- [x] C3. EditorTour.tsx(2462→215) を tour/constants.ts + tour/AnimatedCards + tour/steps/*(10) + 外装3 に分割

## Phase T — テスト導入（issue #39 対応）✅ 完了
- [x] T1. Vitest 導入。`vitest.config.mts`（environment=node、@ エイリアス）、`npm test` / `npm run test:watch`。jsdom は不要のため不採用（store の saveScenario は SSR ガードで no-op）。
- [x] T2. branchChain / scenarioValidation / scenarioUtils の単体テスト。
- [x] T3. editorStore の挙動テスト（autoLink 再リンク・固定start/end保護・branch subtree削除・undo/redo・履歴なし更新・applyPick）→ C1 の behavior-preserving を裏付け。
- 結果: **33 tests passed (4 files)**、tsc=0、next build 成功。

## Review
- 検証: `npx tsc --noEmit`=0、`npx next build`=成功、`npm run lint` エラー0（既存 exhaustive-deps 警告5件のみ、移動先に再配置）。
- ブラウザスモークテスト: /editor/demo-moving でツアーが「ステップ 1/15」まで正常起動・描画、コンソールエラー無し。
- embed バンドル: A1 の createSafeRegex を含め public/embed.js を再ビルド済み。
- C3 の唯一の逸脱: module-level 共有変数 `_tourPanelPos` を get/setTourPanelPos に変更（ES module 単一インスタンスのため挙動等価）。
- 旧 CODE_REVIEW_REPORT.md(2024-12) の critical 指摘はほぼ修正済みだった。実残存負債のみ対応。
- 未対応(意図的): 既存 exhaustive-deps 警告のうち step 内 5件は挙動に踏み込むため据え置き（要個別判断）。
