/* あつーんの録音部屋（rokuon.html）の一覧。
   新しい録音ページを作ったら、ここに1行足す。録音が届いたら state を "done" にする。
   kind：piano / uta / hanashi / kyoku
   state："wait"＝録音待ち、"check"＝届いたか記録で確かめられていない、"making"＝ページを作っている途中、"done"＝届いた
   db：そのページの IndexedDB 名（録音ごとに別の名前。前の下書きは消さない）
   ids：その録音で数える番号の形（同じ db を何ページかで使っているときに分ける）／n：録る数
   login：先生のログインが要る会員サイトのページ（db なし。子どもの名前など、公開できないものはここに書かず、リンクだけ）
   wait：state が "making" のときに出す文（なければ「録音ページを作っている途中です」） */
window.ROKUON = [
  { kind: "piano", state: "wait", page: "rec-kokken.html", db: "miso-kokken", n: 2, title: "黒鍵のエチュード", use: "ピアノ導入アプリ「ショパンで リズムの まねっこ」の伴奏", how: "テンポ80・約24秒を2回" },
  { kind: "piano", state: "wait", page: "rec-mary.html", db: "miso-mary", n: 3, title: "メリーさんの羊", use: "聞いて歌って弾くゲームのお手本", how: "右手のメロディーだけ・約5秒を3つ" },
  { kind: "piano", state: "check", page: "rec-3oct.html", db: "miso-3oct-v5", n: 14, title: "白鍵3オクターブのまねっこ", use: "コース1の音当ての前にやる、まねっこのお手本", how: "ピアノで弾いて、音の名前を歌う。1本約1分を14本" },
  { kind: "uta", state: "wait", page: "rec-koe-mihon.html", db: "miso-koe-mihon", ids: "^P1", n: 18, title: "「こえで おとあて」の聞き取りの見本", use: "ゲームが本物の声を聞き分けられるか確かめる（ゲームの中では流れません）", how: "ページの①〜③、18こ" },
  { kind: "hanashi", state: "wait", page: "rec-koe.html", db: "miso-koe", ids: "^(A|B|C[123]$)", n: 17, title: "「こえで おとあて」のガイドの声", use: "字の読めない子に流れる案内の声", how: "短い文を17こ。ページのC4「きこえた おとの なまえを…」は、今は使っていません" },
  { kind: "hanashi", state: "wait", page: "rec-button.html", db: "miso-button", n: 8, title: "宿題のボタンの声", use: "字の読めない子が、一人で宿題をするときに流れる声", how: "短い言葉を8こ・1つ1〜3秒" },
  { kind: "hanashi", state: "wait", page: "rec-rela.html", db: "miso-rela", n: 9, title: "Re の発音練習の動画・日本語のナレーション", use: "日本語の子に出す「Let's speak English!」Re の練習動画（英語は Emma の声）", how: "短い文を9こ・1つ1〜3秒" },
  { kind: "hanashi", state: "wait", page: "rec-riron.html", db: "miso-riron", n: 5, title: "音楽理論のテスト動画・質問の声", use: "テスト動画25本のうち、まだ声が入っていない5本（リンゴ2つ・むしさん・ちょうちょうさん・がっき）", how: "短い文を5こ・1つ2〜3秒" },
  { kind: "hanashi", state: "wait", page: "rec-ehon3.html", db: "miso-ehon3", n: 38, title: "ピアノのえほん チャプター3・ショパンの声", use: "ピアノ導入アプリの、まだ日本語の声が入っていないところ（くりーとの声）", how: "短い文を38こ。途中でやめても、録った分は残ります" },
  { kind: "hanashi", state: "wait", page: "rec-onpu.html", db: "miso-onpu", n: 8, title: "おんぷの なまえで コインおとしの声", use: "いまは機械の声が読んでいるところ（先生だけの試しのゲーム・生徒には出ていません）", how: "短い文を8こ・1つ1〜3秒" },
  { kind: "hanashi", state: "wait", page: "https://members-staging.misosofimethod.com/?msh_zoonames=1", login: true, title: "どうぶつえん：名前の声（1〜2人で試す用）", use: "どうぶつえんを開いた子に流れる「◯◯くん、こんにちは！」の声", how: "テストサイトのページです。ここで録った声は本番には入りません。全員分は、本番に出たあとに録ります" },
  { kind: "kyoku", state: "open", page: "rec-kyoku.html", db: "miso-kyoku", title: "曲を録る・できた曲を入れる", use: "カラオケやリズム打ちに使う新しい曲", how: "ピアノや鼻歌で録るか、できた曲のファイルを選ぶ。1曲ずつ名前を付けられます" },

  { kind: "hanashi", state: "check", page: "rec-promo.html", title: "教材紹介動画の声（11月）" },
  { kind: "hanashi", state: "check", page: "rec-video.html", title: "アプリの使い方の動画の声（11月）" },
  { kind: "hanashi", state: "check", page: "rec-ja-guide.html", title: "説明アニメ「日本語版をお使いのお母様へ」（11月）" },
  { kind: "hanashi", state: "done", page: "rec-maneko8.html", title: "まねっこリズム 八分・16分" },
  { kind: "hanashi", state: "done", page: "rec-maneko.html", title: "まねっこリズム 12パターン" },
  { kind: "hanashi", state: "done", page: "rec-ichini.html", title: "いちにさんし" },
  { kind: "hanashi", state: "done", page: "rec-story.html", title: "お話の声（たーあー）" },
  { kind: "hanashi", state: "check", page: "rec-rhythm.html", title: "リズムの声（Book 1）" },
  { kind: "hanashi", state: "done", page: "rec.html", title: "ピアノのえほんの声（チャプター1・2）" }
];
