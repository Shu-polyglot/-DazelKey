/* 編集はここから。店舗・メニュー・価格はすべて架空のサンプルです。
   色の物語：クリーム → 黄 → 焦げ茶 → 赤 → 緑 → オレンジ */
const BURGERS=[
  {word:"CLASSIC",name:"クラシック",nameEn:"The Classic",price:1380,line:"はじまりは、やさしいクリーム色から。",lineEn:"It starts soft, in cream.",bg:"#F0DDBB",ink:"#3A1A0C",img:"b-classic",w:1100,h:851,ing:["lettuce","cucumber","leaf","cheese","tomato","onion"]},
  {word:"CHEDDAR",name:"ダブルチェダー",nameEn:"Double Cheddar",price:1580,line:"とろける、チェダーの黄色。",lineEn:"Melted, golden, a little too much.",bg:"#F9B707",ink:"#32140A",img:"b-cheddar",w:1100,h:793,ing:["cheese","tomato","leaf2","cucumber","cheese","onion"]},
  {word:"STACK",name:"ビーフスタック",nameEn:"Beef Stack",price:1980,line:"焼き目の香ばしさを、高く重ねて。",lineEn:"Charred edges, stacked high.",bg:"#3B1D12",ink:"#FFDDB8",img:"b-stack",w:1100,h:1033,k:.96,ing:["onion","cheese","tomato","cucumber","cheese","garlic"]},
  {word:"CHILI",name:"チリチキン",nameEn:"Chili Chicken",price:1480,line:"ひと口で、火がつく赤。",lineEn:"One bite and it lights up.",bg:"#CC2A19",ink:"#FFEBD2",img:"b-chili",w:1100,h:827,ing:["chili","leaf2","pepper","chili","cheese","garlic"]},
  {word:"FRESH",name:"アボカドトマト",nameEn:"Avocado Tomato",price:1480,line:"ひと息つける、アボカドの緑。",lineEn:"A cool, green breath of air.",bg:"#8FBF3F",ink:"#17300C",img:"b-fresh",w:1100,h:974,k:.94,ing:["avocado","cherry","leaf","tomato","avocado","cucumber"]},
  {word:"SHROOM",name:"きのこチーズ",nameEn:"Mushroom Cheese",price:1680,line:"しめくくりは、香ばしいオレンジ。",lineEn:"Toasty orange to finish.",bg:"#F5791B",ink:"#3A1204",img:"b-shroom",w:958,h:885,k:.94,ing:["mushroom","garlic","mushroom2","leaf","onion","mushroom"]},
];
/* 画面の文言。日本語と英語で同じ項目をそろえる */
const COPY={
  ja:{title:"SMASH & CO. ｜ 6つのバーガー",desc:"スワイプするたびに、色も材料も変わる。6つのバーガー。",stage:"6つのバーガー",about:"このサイトについて",prev:"前のバーガー",next:"次のバーガー",
    about1:"制作例として作ったサンプルサイトです。店舗、メニュー、価格はすべて架空で、注文はできません。写真はイメージです。",made:"制作：",credit:"写真はUnsplashのものを、切り抜き・加工して使っています。",close:"閉じる",
    bounce:n=>`${n}を弾ませる`,photo:n=>`${n}の写真`,show:n=>`${n}を表示`,say:(n,p)=>`${n}、${p}`},
  en:{title:"SMASH & CO. | Six burgers",desc:"Six burgers. Every swipe changes the color and the ingredients.",stage:"Six burgers",about:"About this site",prev:"Previous burger",next:"Next burger",
    about1:"This is a sample site made to show our work. The shop, menu and prices are fictional, and you can't place an order. Photos are for illustration.",made:"Made by ",credit:"Photos are from Unsplash, cut out and edited.",close:"Close",
    bounce:n=>`Bounce the ${n}`,photo:n=>`Photo of the ${n}`,show:n=>`Show ${n}`,say:(n,p)=>`${n}, ${p}`},
};
