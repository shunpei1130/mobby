/* ===== Encyclopedia (図鑑) ===== */
const ENCYCLOPEDIA_DATA = [
  // School Male (16)
  { name: "文化祭センターステージモビー", img: "16school/cha/ortp.webp", cat: "school_m", summary: "場の空気を読むのが早く、自然と前に立っているタイプ。", catch: "「盛り上がってる？」が合言葉。場の空気を一瞬で読んで、自分から動けるタイプ。" },
  { name: "体育祭モビー", img: "16school/cha/orti.webp", cat: "school_m", summary: "盛り上がりを作るタイプ。", catch: "「全力で行こうぜ！」仲間と一緒なら、何でも全力で楽しめる。" },
  { name: "廊下ランウェイモビー", img: "16school/cha/orlp.webp", cat: "school_m", summary: "オシャレとノリで場を支配するタイプ。", catch: "「見られてる？ ならもっと決める」。廊下が自分のステージ。" },
  { name: "応援団長モビー", img: "16school/cha/ojtp.webp", cat: "school_m", summary: "仲間を巻き込んで場を熱くするタイプ。", catch: "「俺がやらなきゃ始まらない」。熱さで場を変える力がある。" },
  { name: "裏アカ拡散モビー", img: "16school/cha/qrtp.webp", cat: "school_m", summary: "情報収集と拡散が得意なタイプ。", catch: "「知ってた？」が口癖。情報ネットワークの中心にいる。" },
  { name: "部室たまり場モビー", img: "16school/cha/qrti.webp", cat: "school_m", summary: "気の合う仲間と自分のペースで過ごすタイプ。", catch: "「ここが一番落ち着く」。仲間との空間を自分で作る。" },
  { name: "教科書裏落書きモビー", img: "16school/cha/qrli.webp", cat: "school_m", summary: "独自の世界観を持つクリエイティブタイプ。", catch: "「これ、面白くない？」。自分の世界を表現したい。" },
  { name: "屋上自由時間モビー", img: "16school/cha/orli.webp", cat: "school_m", summary: "マイペースに自由を楽しむタイプ。", catch: "「自由が一番」。束縛を嫌い、自分の時間を大事にする。" },
  { name: "舞台袖実行委員モビー", img: "16school/cha/qjtp.webp", cat: "school_m", summary: "裏方として場を支えるタイプ。", catch: "「誰かがやらないと回らない」。縁の下の力持ち。" },
  { name: "学級委員モビー", img: "16school/cha/ojti.webp", cat: "school_m", summary: "真面目に場を整えるタイプ。", catch: "「ちゃんとやろう」。責任感で周りを引っ張る。" },
  { name: "制服アレンジモビー", img: "16school/cha/qrlp.webp", cat: "school_m", summary: "個性を出しつつルール内で勝負するタイプ。", catch: "「校則ギリ攻める」。自分なりのスタイルにこだわる。" },
  { name: "成績掲示板モビー", img: "16school/cha/ojlp.webp", cat: "school_m", summary: "数字で結果を示すタイプ。", catch: "「結果が全て」。努力を形にすることに価値を感じる。" },
  { name: "模試ランキングモビー", img: "16school/cha/qjlp.webp", cat: "school_m", summary: "目標を立てて計画的に動くタイプ。", catch: "「次は絶対上がる」。戦略的に上を目指す。" },
  { name: "図書委員モビー", img: "16school/cha/qjti.webp", cat: "school_m", summary: "静かな場所で知識を深めるタイプ。", catch: "「この本、面白いよ」。深い知識が武器になる。" },
  { name: "理科室研究モビー", img: "16school/cha/ojli.webp", cat: "school_m", summary: "興味を追求するタイプ。", catch: "「もっと知りたい」。好奇心が原動力。" },
  { name: "自習室モビー", img: "16school/cha/qjli.webp", cat: "school_m", summary: "自分のペースでコツコツ取り組むタイプ。", catch: "「集中できる時間が好き」。一人の時間が力になる。" },
  // School Female (16)
  { name: "文化祭広報モビー", img: "16school/cha/ortp2.webp", cat: "school_f", summary: "人の輪の中心に入りながら、空気を整えて見せ方まで作るタイプ。", catch: "「みんなで盛れよう！」が合言葉。場を回しながら、全体の見せ方まで考えられる。" },
  { name: "昼休みお弁当会モビー", img: "16school/cha/orti2.webp", cat: "school_f", summary: "友達との落ち着く時間を大事にするタイプ。", catch: "「今日も楽しかったね」が最高の褒め言葉。落ち着く仲間との時間が一番の宝物。" },
  { name: "帰り道デートモビー", img: "16school/cha/orlp2.webp", cat: "school_f", summary: "好きな人ができると一気に恋愛モードになるタイプ。", catch: "「好きな人がいると毎日キラキラ」。恋も友達も大事にしたい欲張りさん。" },
  { name: "屋上ひみつ恋モビー", img: "16school/cha/orli2.webp", cat: "school_f", summary: "二人の空気を守りたい慎重派タイプ。", catch: "「二人だけの秘密」が特別。派手にアピールするより、静かに育てたい。" },
  { name: "プリクラ拡散モビー", img: "16school/cha/ojtp2.webp", cat: "school_f", summary: "友達と盛れてる瞬間が最高なタイプ。", catch: "「今日めっちゃ盛れた！」が最高の瞬間。友達と一緒なら何でも楽しい。" },
  { name: "購買前たまり場モビー", img: "16school/cha/ojti2.webp", cat: "school_f", summary: "自分のノリと気分を大事にするタイプ。", catch: "「気分がいいのが一番」。見せびらかすより、今この瞬間を楽しみたい。" },
  { name: "カップル自撮りモビー", img: "16school/cha/ojlp2.webp", cat: "school_f", summary: "恋も見せ方も全力でこだわるタイプ。", catch: "「好きな人と盛れてる私、最強」。恋愛も見せ方も両方こだわりたい。" },
  { name: "放課後即レスモビー", img: "16school/cha/ojli2.webp", cat: "school_f", summary: "自分の気持ちで即行動するタイプ。", catch: "「好きなら即行動」。周りの目より、自分の気持ちが一番大事。" },
  { name: "クラスアルバム映えモビー", img: "16school/cha/qrtp2.webp", cat: "school_f", summary: "控えめだけど抜け目ないタイプ。", catch: "「ここぞという時はちゃんとする」。控えめだけど、抜け目ない。" },
  { name: "図書室まったりモビー", img: "16school/cha/qrti2.webp", cat: "school_f", summary: "静かな空間で本領を発揮するタイプ。", catch: "「無理しない関係が一番」。派手さより、安心できる空間が大事。" },
  { name: "ストーリー匂わせモビー", img: "16school/cha/qrlp2.webp", cat: "school_f", summary: "直接言えないけど気づいてほしいタイプ。", catch: "「察してほしい」が本音。直接言えないけど、気づいてほしい。" },
  { name: "ロッカー手紙モビー", img: "16school/cha/qrli2.webp", cat: "school_f", summary: "大事な気持ちを静かに育てるタイプ。", catch: "「大事な気持ちは静かに育てる」。誠実さで勝負したい。" },
  { name: "ストーリー撮影班モビー", img: "16school/cha/qjtp2.webp", cat: "school_f", summary: "映える瞬間の嗅覚が強い裏方タイプ。", catch: "「いい写真、撮ったよ」が褒め言葉。裏方だけど、センスには自信あり。" },
  { name: "ネイルこだわりモビー", img: "16school/cha/qjti2.webp", cat: "school_f", summary: "自分のテンションのために盛るタイプ。", catch: "「自分が上がるためにやってる」。見せびらかしより、自分の機嫌が大事。" },
  { name: "匂わせプリクラモビー", img: "16school/cha/qjlp2.webp", cat: "school_f", summary: "恋が絡むと見せ方が鋭くなるタイプ。", catch: "「察して…？」が全開。控えめに見えて、勝ち筋はしっかり見てる。" },
  { name: "放課後こっそり通話モビー", img: "16school/cha/qjli2.webp", cat: "school_f", summary: "二人の時間を守りたい恋愛本気タイプ。", catch: "「二人だけの時間が一番」。周りには見せないけど、恋愛には本気。" },
  // Mama (16)
  { name: "連絡網即断司令塔モビー", img: "16school/mama/img/連絡網即断司令塔モビー.webp", cat: "mama", summary: "情報も段取りも回す伴走型。", catch: "情報も段取りも、回すなら私。家族の選択肢を増やす伴走型。" },
  { name: "運動会タイムキーパーモビー", img: "16school/mama/img/運動会タイムキーパーモビー.webp", cat: "mama", summary: "必要なことは即決で整える。でも最後は子に任せる。", catch: "必要なことは即決で整える。でも最後は子に任せる。" },
  { name: "放課後相談ホットラインモビー", img: "16school/mama/img/放課後相談ホットラインモビー.webp", cat: "mama", summary: "心の土台づくりに直球で伴走するタイプ。", catch: "心の土台づくりに直球で伴走。相談が来たら全力で受ける。" },
  { name: "校門あいさつ隊モビー", img: "16school/mama/img/校門あいさつ隊モビー.webp", cat: "mama", summary: "場の空気は明るくする。子のことは任せて見守る。", catch: "場の空気は明るくする。子のことは任せて見守る。" },
  { name: "面談前リサーチモビー", img: "16school/mama/img/面談前リサーチモビー.webp", cat: "mama", summary: "まず情報収集。勝ち筋を見つけて、静かに伴走する。", catch: "まず情報収集。勝ち筋を見つけて、静かに伴走する。" },
  { name: "LINE既読熟考モビー", img: "16school/mama/img/LINE既読熟考モビー.webp", cat: "mama", summary: "すぐ返さないのは、ちゃんと考えてるから。", catch: "すぐ返さないのは、ちゃんと考えてるから。見守り型の情報処理。" },
  { name: "友だち関係ナビモビー", img: "16school/mama/img/友だち関係ナビモビー.webp", cat: "mama", summary: "空気を読みながら、子の人間関係を支える伴走役。", catch: "空気を読みながら、子の人間関係を迷子にしない伴走役。" },
  { name: "ランチ会聞き役モビー", img: "16school/mama/img/ランチ会聞き役モビー.webp", cat: "mama", summary: "急がず焦らず、話を受け止める見守り型。", catch: "急がず焦らず、話を受け止める。土台重視の見守り型。" },
  { name: "家庭内スケジュール司令モビー", img: "16school/mama/img/家庭内スケジュール司令モビー.webp", cat: "mama", summary: "外では静か、家では段取りで勝つ。", catch: "外では静か、家では段取りで勝つ。選択肢重視の伴走型。" },
  { name: "テスト前だけ直球モビー", img: "16school/mama/img/テスト前だけ直球モビー.webp", cat: "mama", summary: "普段は任せるが、締切前だけは直球で軌道修正。", catch: "普段は任せる。だけど締切前だけは直球で軌道修正。" },
  { name: "親子直球作戦会議モビー", img: "16school/mama/img/親子直球作戦会議モビー.webp", cat: "mama", summary: "守る時は守る。子の土台を固めるための作戦会議。", catch: "守る時は守る。子の土台を固めるために、家で作戦会議。" },
  { name: "送迎車内サクッと相談モビー", img: "16school/mama/img/送迎車内サクッと相談モビー.webp", cat: "mama", summary: "短い時間で核心に触れる直球見守り型。", catch: "短い時間で核心に触れる。言ったら任せる、直球見守り型。" },
  { name: "成績表こっそり分析モビー", img: "16school/mama/img/成績表こっそり分析モビー.webp", cat: "mama", summary: "目立たず整えて、勝ち筋を作る。", catch: "目立たず整えて、勝ち筋を作る。観察×選択肢×伴走。" },
  { name: "影の進路リサーチモビー", img: "16school/mama/img/影の進路リサーチモビー.webp", cat: "mama", summary: "口は出さない、でも見ている。選択肢は静かに確保する。", catch: "口は出さない、でも見ている。選択肢は静かに確保する。" },
  { name: "寝る前そっとカウンセルモビー", img: "16school/mama/img/寝る前そっとカウンセルモビー.webp", cat: "mama", summary: "言葉にできない気持ちを拾う静かな伴走。", catch: "言葉にできない気持ちを拾う。土台を整える静かな伴走。" },
  { name: "後方席静観モビー", img: "16school/mama/img/後方席静観モビー.webp", cat: "mama", summary: "必要以上に踏み込まない。安心基地として後ろから支える。", catch: "必要以上に踏み込まない。安心基地として、後ろから支える。" },
  // Night (16)
  { name: "FOURTY FIVEモビー", img: "16night/img/もはふし.webp", cat: "night", summary: "場を支配し、太客を掴み、売上で頂点を取る。", catch: "「私がNo.1。それが全て。」華やかさと戦略で頂点に立つ女王タイプ。" },
  { name: "VENETモビー", img: "16night/img/もはふや.webp", cat: "night", summary: "場を最高に盛り上げる、お祭り大好きタイプ。", catch: "「今夜も最高に楽しもう！」ノリと華やかさで場を支配する。" },
  { name: "JUNGLEモビー", img: "16night/img/もはかし.webp", cat: "night", summary: "SNSと見た目で新規を呼び、数字に変える。", catch: "「映える私が最強の武器」SNS集客力が半端ない現代型キャスト。" },
  { name: "美人茶屋モビー", img: "16night/img/もはかや.webp", cat: "night", summary: "華やかに場を回して、全員を笑顔にする。", catch: "「全員楽しんでる？それが一番大事！」場の空気を最高にするのが使命。" },
  { name: "FABRICモビー", img: "16night/img/もなふし.webp", cat: "night", summary: "品のある接客で太客を掴み、着実に稼ぐ。", catch: "「品と信頼で勝負する」落ち着いた接客力でエースに上り詰めるタイプ。" },
  { name: "azianモビー", img: "16night/img/もなふや.webp", cat: "night", summary: "温かい空間を作り、お客さんの居場所になる。", catch: "「あなたの話、もっと聞かせて？」包容力で虜にする癒しの女神。" },
  { name: "客引き最強モビー", img: "16night/img/もなかし.webp", cat: "night", summary: "ナチュラルな魅力で次々と新規を獲得する。", catch: "「初めまして、が一番得意！」自然体で新規を掴む天才。" },
  { name: "みんなの太陽モビー", img: "16night/img/もなかや.webp", cat: "night", summary: "自然体の明るさで場全体を温める。", catch: "「いるだけで空気が明るくなる」自然体こそ最強の武器。" },
  { name: "太客育成モビー", img: "16night/img/きはふし.webp", cat: "night", summary: "華やかさで掴み、戦略で太客を育てる。", catch: "「あなた特別よ」の一言で太客が完成する。計算と華やかさの二刀流。" },
  { name: "Lalahモビー", img: "16night/img/きはふや.webp", cat: "night", summary: "可愛がられ力で太客に愛される。", catch: "「もう〜甘えさせてよ〜♡」愛嬌と甘え上手で太客のハートを掴む。" },
  { name: "AOIモビー", img: "16night/img/きはかし.webp", cat: "night", summary: "自分をブランド化して高単価で勝負する。", catch: "「私という存在が価値」セルフブランディングで差をつける戦略家。" },
  { name: "SNS戦略家モビー", img: "16night/img/きはかや.webp", cat: "night", summary: "SNSで世界観を作り、ファンを集める。", catch: "「フォロワー＝見込み客」デジタルで差をつける新時代キャスト。" },
  { name: "銀座Chickモビー", img: "16night/img/きなふし.webp", cat: "night", summary: "静かな空間で太客と深い関係を築く。", catch: "「あなただけの特別な時間」VIP対応のプロフェッショナル。" },
  { name: "常連づくりの匠モビー", img: "16night/img/きなふや.webp", cat: "night", summary: "穏やかな関係性で常連を増やし続ける。", catch: "「いつもの場所でいつもの笑顔」安心感で常連を虜にする。" },
  { name: "妃翠モビー", img: "16night/img/きなかし.webp", cat: "night", summary: "目立たないけど、お店の売上を支える影の実力者。", catch: "「数字は裏で作るもの」静かに結果を出す最強のサポーター。" },
  { name: "居場所づくりモビー", img: "16night/img/きなかや.webp", cat: "night", summary: "お客さんにとっての帰る場所を作る。", catch: "「ここに来ると落ち着くでしょ？」温かい居場所を提供する癒しの存在。" },
  // Stan (推し活) (16)
  { name: "現場至上主義推しモビー", img: "16stan/img/現場至上主義推しモビー.webp", cat: "stan", summary: "現場の熱と発信の勢いで、推しの魅力をまっすぐ届ける。", catch: "生活に現場が組み込まれていて、推しの「今この瞬間」を取り逃さないタイプ。" },
  { name: "箱推し熱心モビー", img: "16stan/img/箱推し熱心モビー.webp", cat: "stan", summary: "グループ・作品・界隈ごと好きになれるタイプ。", catch: "現場で拾った熱を発信して、仲間の熱量も上げていく。" },
  { name: "ソロ神聖視推しモビー", img: "16stan/img/ソロ神聖視推しモビー.webp", cat: "stan", summary: "推し単体の尊さを自分の中で丁寧に守るタイプ。", catch: "現場には行く。けど騒がない。比較や雑音から距離を取って守り抜く。" },
  { name: "作品反復推しモビー", img: "16stan/img/作品反復推しモビー.webp", cat: "stan", summary: "作品・演出・空気感まで含めて味わい、繰り返し反芻する。", catch: "静かだけど、体験の深度がすごい。センスが良い通なタイプ。" },
  { name: "リアクション職人推しモビー", img: "16stan/img/リアクション職人推しモビー.webp", cat: "stan", summary: "日々の供給をこまめに拾って反応するタイプ。", catch: "在宅で毎日、反応で支える。「届く応援」を積み上げていく。" },
  { name: "布教うまい推しモビー", img: "16stan/img/布教うまい推しモビー.webp", cat: "stan", summary: "推しの良さを見つけて、相手に合わせて刺さる1本を渡せる。", catch: "在宅で毎日、推しの入口を作る。沼の案内人。" },
  { name: "やさしい見守り推しモビー", img: "16stan/img/やさしい見守り推しモビー.webp", cat: "stan", summary: "距離感を丁寧に保ち、健全な応援で長く推す。", catch: "在宅で毎日、推しを静かに大事にする。落ち着いたタイプ。" },
  { name: "尊い記録係推しモビー", img: "16stan/img/尊い記録係推しモビー.webp", cat: "stan", summary: "スクショ・メモ・日記で推しの良さを丁寧に保管する。", catch: "在宅で毎日、尊さを残して守る。保存神タイプ。" },
  { name: "ご褒美課金推しモビー", img: "16stan/img/ご褒美課金推しモビー.webp", cat: "stan", summary: "普段は追いすぎないが、ここぞで一気に熱が爆発する。", catch: "節目で現場、そこで全部出す。メリハリが上手いタイプ。" },
  { name: "まとめ読み推しモビー", img: "16stan/img/まとめ読み推しモビー.webp", cat: "stan", summary: "イベント期に現場で回収して箱の魅力をまとめて共有。", catch: "現場はまとめて、良さはまとめて届ける。堅実タイプ。" },
  { name: "1コンテンツ一点突破推しモビー", img: "16stan/img/1コンテンツ一点突破推しモビー.webp", cat: "stan", summary: "一点へ全集中するタイプ。現場で満足して余韻を大事にする。", catch: "ここだけは絶対、を静かに取りに行く。芯がある人。" },
  { name: "成長見守り推しモビー", img: "16stan/img/成長見守り推しモビー.webp", cat: "stan", summary: "箱・作品の変化を楽しみ、長期の物語を愛する。", catch: "節目で会って、静かに長く見届ける。大人で温かいタイプ。" },
  { name: "一気見感想投下推しモビー", img: "16stan/img/一気見感想投下推しモビー.webp", cat: "stan", summary: "在宅でまとめて視聴し、感情をそのまま言葉にして投下。", catch: "溜めて一気、感情も一気に出す。熱量が分かりやすいタイプ。" },
  { name: "情報収集ガチ推しモビー", img: "16stan/img/情報収集ガチ推しモビー.webp", cat: "stan", summary: "出演・記事・データまで拾い、全体像を掴む。", catch: "週末に集めて、界隈の検索窓になる。情報の質が高いタイプ。" },
  { name: "ガチ分析推しモビー", img: "16stan/img/ガチ分析推しモビー.webp", cat: "stan", summary: "歌・演技・プレーの型や伸びを読み、言語化できる。", catch: "静かに見て、構造で推しを語れる。研究者タイプ。" },
  { name: "箱ごと見守り推しモビー", img: "16stan/img/箱ごと見守り推しモビー.webp", cat: "stan", summary: "作品・チーム・世界観・界隈まで含めて長い物語として愛する。", catch: "週末に静かに、箱の未来を見届ける。やさしくて大人なタイプ。" },
  // Love (メンヘラ) (16)
  { name: "余裕ぶっこきモビー", img: "16love/img/余裕ぶっこきモビー.webp", cat: "love", summary: "好きでも自分のペースを崩さず、恋愛でメンタルを保てるタイプ。", catch: "好きでも追わない。メンタル鉄壁の恋愛強者。" },
  { name: "メンタル紙モビー", img: "16love/img/メンタル紙モビー.webp", cat: "love", summary: "外では平静でも、内心は繊細で返信一つに揺れやすいタイプ。", catch: "表には出さないけど、内心メンタル紙。すぐ破れる。" },
  { name: "病みスト即消しモビー", img: "16love/img/病みスト即消しモビー.webp", cat: "love", summary: "勢いで感情を出すが、切り替えが早く立て直せるタイプ。", catch: "病みスト上げて3分で消す。そしてケロッとしてる。" },
  { name: "黒背景ポエムモビー", img: "16love/img/黒背景ポエムモビー.webp", cat: "love", summary: "恋の痛みを言葉にする才能が高い、感受性強めのタイプ。", catch: "恋の痛みは黒背景に白文字で綴る。退廃系の詩人。" },
  { name: "即レス命モビー", img: "16love/img/即レス命モビー.webp", cat: "love", summary: "返信速度を大切にしつつ、恋愛バランスも取れるタイプ。", catch: "既読？即レス。返信速度が愛の証。" },
  { name: "返信こないと死モビー", img: "16love/img/返信こないと死モビー.webp", cat: "love", summary: "返信待ちで不安が膨らみやすい、繊細で一途なタイプ。", catch: "返信が来ない。もう死ぬ。…って本気で思ってる。" },
  { name: "量産型メンヘラモビー", img: "16love/img/量産型メンヘラモビー.webp", cat: "love", summary: "感情表現が素直で、落ち込んでも回復が早いタイプ。", catch: "量産型の見た目に量産型のメンヘラ。でも回復は早い。" },
  { name: "共依存沼モビー", img: "16love/img/共依存沼モビー.webp", cat: "love", summary: "相手を想う気持ちが強く、関係にのめり込みやすいタイプ。", catch: "お互いに依存しあって、離れられない共依存沼。" },
  { name: "情緒ジェットコースターモビー", img: "16love/img/情緒ジェットコースターモビー.webp", cat: "love", summary: "感情の波が激しいが、自己回復力も高いタイプ。", catch: "情緒の上下が激しすぎて自分でも追いつけない。" },
  { name: "闇堕ちモビー", img: "16love/img/闇堕ちモビー.webp", cat: "love", summary: "不安が高まると距離を取りがちで、抱え込みやすいタイプ。", catch: "好きになると闇堕ち。黙って消える系メンヘラ。" },
  { name: "メンヘラ発動モビー", img: "16love/img/メンヘラ発動モビー.webp", cat: "love", summary: "恋で衝動的になりやすいが、戻りも早いタイプ。", catch: "恋するとメンヘラ発動。でもすぐ正気に戻る。" },
  { name: "好きすぎて滅モビー", img: "16love/img/好きすぎて滅モビー.webp", cat: "love", summary: "好きな相手に全力になり、生活まで影響しやすいタイプ。", catch: "好きすぎて自分が滅ぶ。一途が行きすぎた結果。" },
  { name: "独占欲バグモビー", img: "16love/img/独占欲バグモビー.webp", cat: "love", summary: "好きな人を強く求める反面、切り替えもできるタイプ。", catch: "独占欲がバグってる。彼の全部が欲しい。" },
  { name: "イカ焼きモビー", img: "16love/img/イカ焼きモビー.webp", cat: "love", summary: "痛みを内側に抱え込みやすい、我慢強く繊細なタイプ。", catch: "全部内側で抱え込む。腕には絆創膏。痛みは見せない。" },
  { name: "情緒バグモビー", img: "16love/img/情緒バグモビー.webp", cat: "love", summary: "感情の切替が激しく、共感で回復するタイプ。", catch: "情緒がバグりすぎ。泣いて怒って笑って、全部同時。" },
  { name: "恋愛ゾンビモビー", img: "16love/img/恋愛ゾンビモビー.webp", cat: "love", summary: "何度沈んでも立ち上がる、不死身の恋愛タイプ。", catch: "何度沈んでも這い上がる。恋愛ゾンビ、不死身のメンヘラ。" },
  // Romance (恋愛モビー診断) (16)
  { name: "花束の主人公モビー", img: "16renai/image/lovemobby/花束の主人公.webp", cat: "romance", summary: "恋の主役感と、ときめきと、見せたくなる幸せを持ったタイプ。", catch: "愛される実感も、特別な瞬間も、かわいく残したい恋の主人公。" },
  { name: "秘密の星モビー", img: "16renai/image/lovemobby/秘密の星.webp", cat: "romance", summary: "特別に愛されたいけど、その恋は二人だけで大切にしたいタイプ。", catch: "目立たなくても、二人だけの空でちゃんと輝く恋を選ぶ。" },
  { name: "ひなたの愛され人モビー", img: "16renai/image/lovemobby/ひなたの愛され人.webp", cat: "romance", summary: "離したくない安心と、周りにも伝わる愛され感を求めやすいタイプ。", catch: "近くにいてくれる安心と、愛されている空気をまっすぐ受け取る。" },
  { name: "雨宿りの待ち人モビー", img: "16renai/image/lovemobby/雨宿りの待ち人.webp", cat: "romance", summary: "大切にされている実感を、静かに深く受け取りたいタイプ。", catch: "急がず騒がず、雨が止むまで寄り添える恋を待っている。" },
  { name: "風まかせの小悪魔モビー", img: "16renai/image/lovemobby/風まかせの小悪魔.webp", cat: "romance", summary: "自由さとときめき、そして少し見せたくなる魅力を持つタイプ。", catch: "つかまえたいのに風みたい。軽やかな距離感で恋を揺らす。" },
  { name: "月影のミューズモビー", img: "16renai/image/lovemobby/月影のミューズ.webp", cat: "romance", summary: "自由でいたいけど、恋の特別感は二人だけで味わいたいタイプ。", catch: "月明かりみたいに静かで、二人だけに届くロマンを持っている。" },
  { name: "晴れ間の本命モビー", img: "16renai/image/lovemobby/晴れ間の本命.webp", cat: "romance", summary: "自分の時間も大事にしながら、安心できる本命感を求めるタイプ。", catch: "自由に過ごしても、帰る場所はちゃんと本命のそば。" },
  { name: "静かな灯モビー", img: "16renai/image/lovemobby/静かな灯.webp", cat: "romance", summary: "自由と安心を大事にしながら、二人だけの深い愛情を育てるタイプ。", catch: "派手に燃えなくても、消えない灯りみたいに恋を守る。" },
  { name: "恋に旗を振る人モビー", img: "16renai/image/lovemobby/恋に旗を振る人.webp", cat: "romance", summary: "相手を支えながら、一緒にときめく時間を外にも残したいタイプ。", catch: "好きな人の隣で旗を振り、二人の楽しい瞬間を残していく。" },
  { name: "胸奥のロマンモビー", img: "16renai/image/lovemobby/胸奥のロマン.webp", cat: "romance", summary: "相手を支えながら、二人だけのロマンチックな世界を大切にするタイプ。", catch: "胸の奥にしまった物語を、好きな人とだけ静かに育てる。" },
  { name: "陽だまりを分ける人モビー", img: "16renai/image/lovemobby/陽だまりを分ける人.webp", cat: "romance", summary: "支え合う安心感を、周りにも伝わる形で残したいタイプ。", catch: "あたたかさを一人占めせず、好きな人と分け合える恋。" },
  { name: "毛布をかける守り人モビー", img: "16renai/image/lovemobby/毛布をかける守り人.webp", cat: "romance", summary: "離したくない気持ちで支えながら、二人だけの安心できる関係を大事にするタイプ。", catch: "言葉より先に毛布をかける。守ることで愛を伝える人。" },
  { name: "地図を広げる冒険家モビー", img: "16renai/image/lovemobby/地図を広げる冒険家.webp", cat: "romance", summary: "自由さとときめきを大切にしながら、楽しい恋を形に残したいタイプ。", catch: "恋を冒険みたいに楽しみ、行き先も思い出も一緒に広げる。" },
  { name: "夜風のロマンチストモビー", img: "16renai/image/lovemobby/夜風のロマンチスト.webp", cat: "romance", summary: "自由な距離感の中で、二人だけのロマンを静かに育てるタイプ。", catch: "近すぎず遠すぎず、夜風みたいな距離でロマンを運ぶ。" },
  { name: "余白を飾る演出家モビー", img: "16renai/image/lovemobby/余白を飾る演出家.webp", cat: "romance", summary: "自由で自然体だけど、関係性の見せ方にもセンスが出るタイプ。", catch: "無理に詰め込まず、余白までかわいく見せる恋の演出家。" },
  { name: "静かな港の相棒モビー", img: "16renai/image/lovemobby/静かな港の相棒.webp", cat: "romance", summary: "自由と安心、そして二人だけの信頼を長く育てるタイプ。", catch: "それぞれ旅しても、戻れる港がある。静かに強い相棒の恋。" },
  // Nyan-koi (にゃん恋 / にゃこモビー) (16)
  { name: "抱っこ待ちラグドール", img: "16nyako/img/ragdoll.webp", cat: "nyako", summary: "ラグドールがモチーフのにゃこモビー。いつも隣。安心できる相手には、体も気持ちも全力でもたれかかる。", catch: "ぎゅっとされたら、全身とろけます。" },
  { name: "見つめて拗ねるペルシャ", img: "16nyako/img/persian.webp", cat: "nyako", summary: "ペルシャがモチーフのにゃこモビー。おっとり見守りつつ、相手の一番でいたい。拗ねるのは愛情の裏返し。", catch: "言葉にしないで、じーっと見つめます。" },
  { name: "やさしい大きな甘えんぼメインクーン", img: "16nyako/img/maine-coon.webp", cat: "nyako", summary: "メインクーンがモチーフのにゃこモビー。直感で距離を縮めて、ぴったり寄り添う。おおらかに受け止める包容力つき。", catch: "体は大きいけれど、心はいつも甘えんぼ。" },
  { name: "おしゃべり独占三毛猫", img: "16nyako/img/mike-neko.webp", cat: "nyako", summary: "三毛猫がモチーフのにゃこモビー。連絡も会話もたっぷり。いちばんでいたいと素直に伝えるタイプ。", catch: "好きな人には、全力で「にゃー！」と話しかける。" },
  { name: "そっと隣のスコティッシュフォールド", img: "16nyako/img/scottish-fold.webp", cat: "nyako", summary: "スコティッシュフォールドがモチーフのにゃこモビー。つかず離れず、でも同じ空間にはいる。穏やかで安定した関係を育てるタイプ。", catch: "照れくさくて触られるのは苦手。でも、隣にはいたい。" },
  { name: "心を開いたらひとすじロシアンブルー", img: "16nyako/img/russian-blue.webp", cat: "nyako", summary: "ロシアンブルーがモチーフのにゃこモビー。時間をかけて信頼を築き、気を許した相手にはぴったり。嫉妬は静かに燃やす。", catch: "懐くまでは長い。懐いたら、あなただけ。" },
  { name: "ツンと陽気なマンチカン", img: "16nyako/img/munchkin.webp", cat: "nyako", summary: "マンチカンがモチーフのにゃこモビー。からかいながらも一緒に遊ぶのが好き。おおらかで、小さなことは気にしない。", catch: "ご機嫌なときは、ちょこちょこ遊びのお誘い。" },
  { name: "後追い黒ヒョウボンベイ", img: "16nyako/img/bombay.webp", cat: "nyako", summary: "ボンベイがモチーフのにゃこモビー。素直にはなれないけれど、そばには必ずいる。他の誰かが近づくと、静かにムッとする。", catch: "クールな見た目、でも気づけば足元にいます。" },
  { name: "のんびり森の王子ノルウェージャン", img: "16nyako/img/norwegian-forest.webp", cat: "nyako", summary: "ノルウェージャンフォレストキャットがモチーフのにゃこモビー。ひとり時間も恋人の時間も大事。穏やかで、嫉妬もあまりしない。", catch: "ゆったり構えて、素直に「好き」と言えます。" },
  { name: "気品あふれる焼きもちアンゴラ", img: "16nyako/img/turkish-angora.webp", cat: "nyako", summary: "ターキッシュアンゴラがモチーフのにゃこモビー。自分の時間も大事、でも一番でいたい。気持ちは素直に伝えるのに、慎重で時間をかける。", catch: "優雅にふるまいます。でも、見ています。" },
  { name: "好奇心まっしぐらピクシーボブ", img: "16nyako/img/pixie-bob.webp", cat: "nyako", summary: "ピクシーボブがモチーフのにゃこモビー。楽しいことを一緒にやるのが愛情表現。おおらかで、束縛もしない。", catch: "好きなものには、いっきに駆け寄ります。" },
  { name: "キツネしっぽの自由人ソマリ", img: "16nyako/img/somali.webp", cat: "nyako", summary: "ソマリがモチーフのにゃこモビー。自由にいたいけど、いちばんでいたい。感情が素直で、表情もころころ変わる。", catch: "ふわふわしっぽで、気まぐれにじゃれつきます。" },
  { name: "頼れる大樹のサイベリアン", img: "16nyako/img/siberian.webp", cat: "nyako", summary: "サイベリアンがモチーフのにゃこモビー。自立した関係が理想。ベタベタはしないが、芯のある愛情を持っている。", catch: "ツンとしてるけど、いざというときいちばん頼れます。" },
  { name: "繊細ガードのネベルング", img: "16nyako/img/nebelung.webp", cat: "nyako", summary: "ネベルングがモチーフのにゃこモビー。慎重に相手を見て、心を許したら一途。やきもちは態度に出さず、内側で燃やす。", catch: "警戒心は強いけれど、心を許した人にはとことん一途。" },
  { name: "自由奔放な冒険家ターキッシュバン", img: "16nyako/img/turkish-van.webp", cat: "nyako", summary: "ターキッシュバンがモチーフのにゃこモビー。お互いに自由。でも、楽しいことは一緒にやりたい。おおらかで、嫉妬もほぼなし。", catch: "気が向いたら、思いきり飛び込みます。" },
  { name: "ワイルド独占ベンガル", img: "16nyako/img/bengal.webp", cat: "nyako", summary: "ベンガルがモチーフのにゃこモビー。刺激と冒険が好き。態度は強気でも、特別扱いされたいタイプ。", catch: "強気でワイルド。でも、いちばんになりたい。" },
];

const SCHOOL_NOTE_NAME_ALIASES = {
  "もしランキングモビー": "模試ランキングモビー",
  "教科書落書きモビー": "教科書裏落書きモビー",
  "裏垢拡散モビー": "裏アカ拡散モビー",
  "購買前溜まり場モビー": "購買前たまり場モビー"
};

function normalizeSchoolNoteName(rawName = "") {
  return String(rawName || "")
    .replace(/\.[^.]+$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

const SCHOOL_NOTE_LOOKUP = ENCYCLOPEDIA_DATA
  .filter((item) => item.cat === "school_m" || item.cat === "school_f")
  .reduce((acc, item) => {
    acc[normalizeSchoolNoteName(item.name)] = item;
    return acc;
  }, {});

    // Public series only. Archived entries stay available to the existing lookup code.
    function initEncyclopedia() {
      const popup = document.getElementById('encyclopediaPopup');
      if (!popup) return;
      const get = id => popup.querySelector('#' + id);
      const browse = get('encyBrowse');
      const detail = get('encyDetail');
      const results = get('encyResults');
      if (popup.dataset.galleryReady) {
        detail.hidden = true;
        browse.hidden = false;
        get('encyCount').textContent = get('encyGrid').querySelectorAll('button:not([hidden])').length + '件';
        return;
      }

      const series = {
        school_m: { label: '学校男子', title: '学校', path: '16school' },
        school_f: { label: '学校女子', title: '学校', path: '16school' },
        stan: { label: '推し活', path: '16stan' },
        love: { label: 'メンヘラ', path: '16love' },
        romance: { label: '恋愛', path: '16renai' },
        nyako: { label: 'にゃん恋', path: '16nyako' }
      };
      const search = get('encySearch');
      const count = get('encyCount');
      const grid = get('encyGrid');
      const filters = get('encyFilters');
      const template = get('encyTemplate');
      const portrait = get('encyImage');
      let selected = 'all';
      let matches = [];
      let position = 0;

      function normalize(text) {
        return text.normalize('NFKC').toLowerCase().replace(/[ぁ-ゖ]/g,
          kana => String.fromCharCode(kana.charCodeAt(0) + 96));
      }

      const entries = ENCYCLOPEDIA_DATA.filter(item => series[item.cat]).map(item => {
        const category = series[item.cat];
        const tile = template.content.firstElementChild.cloneNode(true);
        tile.dataset.series = item.cat;
        tile.querySelector('.ency-label').textContent = item.name;
        tile.setAttribute('aria-label', category.label + '・' + item.name);
        const image = tile.querySelector('img');
        image.addEventListener('error', () => { image.hidden = true; });
        image.src = item.img;
        grid.append(tile);
        const aliases = Object.keys(SCHOOL_NOTE_NAME_ALIASES).filter(alias => SCHOOL_NOTE_NAME_ALIASES[alias] === item.name);
        const text = normalize([item.name, category.label, item.summary, item.catch, ...aliases].join(' '));
        return { item, tile, text };
      });

      function filter() {
        const words = normalize(search.value).trim().split(/\s+/);
        matches = entries.filter(({ item, tile, text }) => {
          const show = (selected === 'all' || item.cat === selected) && words.every(word => text.includes(word));
          tile.hidden = !show;
          return show;
        });
        count.textContent = matches.length + '件';
        get('encyEmpty').hidden = matches.length > 0;
        results.scrollTop = 0;
      }

      function selectSeries(key) {
        selected = key;
        for (const button of filters.children) {
          button.setAttribute('aria-pressed', String(button.dataset.series === key));
        }
        filter();
      }

      for (const [key, category] of Object.entries({ all: { label: 'すべて' }, ...series })) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.series = key;
        button.textContent = category.label;
        button.addEventListener('click', () => selectSeries(key));
        filters.append(button);
      }

      function showProfile(index) {
        position = (index + matches.length) % matches.length;
        const { item } = matches[position];
        const category = series[item.cat];
        browse.hidden = true;
        detail.hidden = false;
        detail.dataset.series = item.cat;
        get('encyPager').hidden = matches.length < 2;
        count.textContent = (position + 1) + ' / ' + matches.length;
        portrait.hidden = false;
        portrait.src = item.img;
        get('encyCategory').textContent = category.label;
        get('encyName').textContent = item.name;
        get('encyCatch').textContent = item.catch;
        get('encySummary').textContent = item.summary;
        const start = get('encyStart');
        start.href = category.path + '/index.html';
        start.textContent = (category.title || category.label) + 'モビー診断へ';
        detail.scrollTop = 0;
      }

      function backToList() {
        detail.hidden = true;
        browse.hidden = false;
        count.textContent = matches.length + '件';
        matches[position].tile.focus({ preventScroll: true });
        matches[position].tile.scrollIntoView({ block: 'nearest' });
      }

      search.addEventListener('input', filter);
      get('encyReset').addEventListener('click', () => {
        search.value = '';
        selectSeries('all');
        search.focus();
      });
      grid.addEventListener('click', event => {
        const tile = event.target.closest('.ency-tile');
        const index = matches.findIndex(entry => entry.tile === tile);
        if (index < 0) return;
        showProfile(index);
        get('encyBack').focus({ preventScroll: true });
      });
      portrait.addEventListener('error', () => { portrait.hidden = true; });
      get('encyBack').addEventListener('click', backToList);
      get('encyPrev').addEventListener('click', () => showProfile(position - 1));
      get('encyNext').addEventListener('click', () => showProfile(position + 1));
      popup.addEventListener('keydown', event => {
        if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
        if (detail.hidden) {
          if (event.key !== 'Escape' || event.target !== search || !search.value) return;
          search.value = '';
          filter();
        } else if (event.key === 'Escape') {
          backToList();
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          showProfile(position + (event.key === 'ArrowLeft' ? -1 : 1));
        } else return;
        event.preventDefault();
        event.stopPropagation();
      });
      selectSeries('all');
      popup.dataset.galleryReady = 'true';
    }
