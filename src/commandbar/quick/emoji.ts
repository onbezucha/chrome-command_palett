import { norm, type QuickCtx, type QuickResult } from './types'

/**
 * Vyhledávač emoji: `:smile`, `:úsměv`, `emoji srdce`. Vlastní kompaktní sada běžných emoji
 * (bez závislosti); formát řádku je `emoji|česky,klíčová slova|english,keywords`.
 * První slovo v každém seznamu je zobrazený název.
 */
const RAW = `
😀|úsměv,usmívat se,radost|grin,smile,happy
😃|úsměv,velký úsměv,šťastný|smile,happy,joy
😄|smích,veselý|laugh,happy,smile
😁|škleb,zubit se|beam,grin
😆|smích,hihňat se|laughing,haha
😅|úleva,pot,nervózní smích|sweat,relief,nervous
😂|slzy smíchu,smích,lol|joy,tears,laugh,lol
🤣|válet se smíchy,smích|rofl,rolling,laugh
🙂|mírný úsměv|slight smile
😉|mrknutí,mrkat|wink
😊|červenat se,spokojený|blush,happy
😇|anděl,svatozář|angel,halo,innocent
🥰|zamilovaný,srdíčka|love,hearts,adore
😍|oči srdce,zamilovaný|heart eyes,love
🤩|hvězdy v očích,wow|star struck,wow
😘|pusa,polibek|kiss,blow kiss
😋|mlask,dobré jídlo|yum,tasty,delicious
😛|jazyk|tongue
😜|jazyk mrknutí,blázen|tongue wink,crazy
🤪|šílený,bláznivý|zany,crazy
🤗|objetí,obejmout|hug,hugging
🤔|přemýšlet,hmm|thinking,hmm
🤨|zvednuté obočí,pochybnost|raised eyebrow,skeptical
😐|neutrální,bez emocí|neutral,meh
😑|bez výrazu|expressionless
😶|bez úst,ticho|no mouth,silent
🙄|protočené oči|eye roll,rolling eyes
😏|úšklebek,samolibý|smirk
😒|znuděný,nespokojený|unamused
😞|zklamaný,smutný|disappointed,sad
😔|zamyšlený,smutný|pensive,sad
😟|ustaraný|worried
😕|zmatený|confused
🙁|zamračený|frown
😣|vytrvalý,trpět|persevere,struggle
😖|zmatený,frustrace|confounded
😫|unavený|tired,weary
😩|vyčerpaný,zoufalý|weary,exhausted
😢|slza,pláč|cry,tear,sad
😭|hlasitý pláč,brečet|sob,crying,loud cry
😤|vzdor,pára z nosu|triumph,huff,steam
😠|naštvaný,zlý|angry,mad
😡|vzteklý,zuřivý|rage,furious,pouting
🤬|nadávky,kletby|swearing,cursing
🤯|výbuch hlavy,šok|mind blown,exploding head
😳|rudnout,ostuda|flushed,embarrassed
🥵|horko,přehřátý|hot,overheated
🥶|zima,mrznout|cold,freezing
😱|křik,hrůza,strach|scream,fear,shocked
😨|strach,vyděšený|fearful,scared
😰|úzkost,studený pot|anxious,sweat
😥|úleva,smutný pot|sad relieved
😓|studený pot,těžký den|downcast sweat
🤤|slintání,chuť|drooling
😴|spánek,spát,zzz|sleeping,sleep,zzz
😪|ospalý|sleepy
🥱|zívání,nuda|yawn,bored
😷|rouška,nemoc|mask,sick
🤒|teploměr,horečka,nemocný|thermometer,fever,sick
🤕|obvaz,zranění|bandage,hurt,injured
🤢|nevolnost,zelený|nauseated,sick
🤮|zvracení|vomit
🤧|kýchání,nachlazení|sneeze,cold
😎|sluneční brýle,cool|sunglasses,cool
🤓|šprt,brýle|nerd,glasses
🧐|monokl,zkoumat|monocle,inspect
🥳|oslava,párty|party,celebrate
🤠|kovboj|cowboy
🤡|klaun|clown
😈|ďábel,zlobivý|devil,imp,evil
👿|zlý ďábel|angry devil
💀|lebka,smrt|skull,dead
☠️|lebka a kosti,nebezpečí|skull and crossbones,danger
👻|duch|ghost
👽|mimozemšťan,ufo|alien
🤖|robot|robot
💩|hovno,kakat|poop,poo
🙈|opice nevidím,styd|see no evil,monkey
🙉|opice neslyším|hear no evil
🙊|opice nemluvím|speak no evil
👋|mávání,ahoj,pozdrav|wave,hello,hi,bye
✋|ruka,stop|hand,stop,high five
🖐️|otevřená dlaň|raised hand,palm
👌|ok,v pořádku|ok,okay,perfect
🤌|sevřené prsty,italská ruka|pinched fingers
✌️|vítězství,mír,dva prsty|victory,peace
🤞|držet palce,zkřížené prsty|fingers crossed,luck
🤟|miluji tě|love you gesture
🤘|rock,rohy|rock on,horns
🤙|zavolej mi|call me
👈|ukázat vlevo|point left
👉|ukázat vpravo|point right
👆|ukázat nahoru|point up
👇|ukázat dolů|point down
☝️|ukazováček nahoru|index pointing up
👍|palec nahoru,souhlas,dobře|thumbs up,like,yes,approve
👎|palec dolů,nesouhlas|thumbs down,dislike,no
✊|pěst|fist
👊|úder,pěst|punch,fist bump
👏|potlesk,tleskat,bravo|clap,applause
🙌|ruce nahoru,hurá|raised hands,hooray
🤝|podání ruky,dohoda|handshake,deal
🙏|prosím,díky,modlitba|pray,please,thanks,folded hands
✍️|psaní,podpis|writing,write
💪|biceps,síla,sval|muscle,strong,flex
🦾|robotická paže|mechanical arm
👀|oči,koukat|eyes,look
👁️|oko|eye
🧠|mozek,myšlení|brain
🫶|srdce z rukou|heart hands
❤️|srdce,láska,červené srdce|heart,love,red heart
🧡|oranžové srdce|orange heart
💛|žluté srdce|yellow heart
💚|zelené srdce|green heart
💙|modré srdce|blue heart
💜|fialové srdce|purple heart
🖤|černé srdce|black heart
🤍|bílé srdce|white heart
💔|zlomené srdce|broken heart
💕|dvě srdce|two hearts
💖|jiskřící srdce|sparkling heart
💘|srdce se šípem,amor|heart arrow,cupid
💯|sto bodů,stovka,perfektní|hundred,100,perfect
💥|výbuch,bum|boom,collision,explosion
💫|závrať,hvězdičky|dizzy,stars
💦|kapky,voda,pot|sweat drops,water
💨|úprk,vítr|dash,wind
💤|spánek,zzz|zzz,sleep
🔥|oheň,hoří,žhavé|fire,hot,flame,lit
✨|jiskry,třpyt,nové|sparkles,new,shine
⭐|hvězda|star
🌟|zářící hvězda|glowing star
⚡|blesk,rychlé,energie|lightning,fast,zap,energy
☀️|slunce,slunečno|sun,sunny
🌙|měsíc,noc|moon,night,crescent
☁️|mrak,oblačno|cloud
🌧️|déšť,deštivo|rain,rainy
❄️|sníh,vločka,zima|snow,snowflake,winter
☃️|sněhulák|snowman
🌈|duha|rainbow
🌊|vlna,moře|wave,ocean,sea
🌍|země,svět,glóbus|earth,world,globe
🌱|sazenice,klíček|seedling,sprout
🌲|strom,jehličnan|tree,evergreen
🌳|listnatý strom|deciduous tree
🌴|palma,dovolená|palm,vacation
🌵|kaktus|cactus
🌷|tulipán,květina|tulip,flower
🌹|růže|rose
🌻|slunečnice|sunflower
🍀|čtyřlístek,štěstí|clover,luck
🍁|javorový list,podzim|maple leaf,autumn
🍄|houba,muchomůrka|mushroom
🐶|pes,pejsek|dog,puppy
🐱|kočka,kočička|cat,kitten
🐭|myš|mouse
🐹|křeček|hamster
🐰|králík,zajíc|rabbit,bunny
🦊|liška|fox
🐻|medvěd|bear
🐼|panda|panda
🐨|koala|koala
🐯|tygr|tiger
🦁|lev|lion
🐮|kráva|cow
🐷|prase|pig
🐸|žába,žabák|frog
🐵|opice|monkey
🐔|kuře,slepice|chicken
🐧|tučňák|penguin
🐦|pták,ptáček|bird
🦉|sova|owl
🦄|jednorožec|unicorn
🐝|včela|bee
🦋|motýl|butterfly
🐛|housenka,brouk,chyba|bug,caterpillar
🐢|želva|turtle
🐍|had|snake
🐙|chobotnice|octopus
🐠|ryba|fish
🐬|delfín|dolphin
🐳|velryba|whale
🍎|jablko,červené jablko|apple,red apple
🍐|hruška|pear
🍊|pomeranč,mandarinka|orange,tangerine
🍋|citron|lemon
🍌|banán|banana
🍉|meloun|watermelon
🍇|hrozny,víno|grapes
🍓|jahoda|strawberry
🍒|třešně|cherries
🍑|broskev|peach
🥑|avokádo|avocado
🍅|rajče|tomato
🥕|mrkev|carrot
🌽|kukuřice|corn
🥔|brambor|potato
🍞|chléb,pečivo|bread
🥐|croissant,rohlík|croissant
🧀|sýr|cheese
🥚|vejce|egg
🥓|slanina|bacon
🍔|hamburger|burger,hamburger
🍟|hranolky|fries
🍕|pizza|pizza
🌭|párek v rohlíku,hotdog|hot dog
🌮|taco|taco
🍝|špagety,těstoviny|spaghetti,pasta
🍣|sushi|sushi
🍜|nudle,polévka|noodles,ramen
🍩|donut,kobliha|donut
🍪|sušenka,cookie|cookie,biscuit
🎂|dort,narozeniny|cake,birthday
🍰|koláč,řez dortu|cake slice
🍫|čokoláda|chocolate
🍿|popcorn|popcorn
🍺|pivo|beer
🍻|přípitek pivem,na zdraví|cheers,beers
🍷|víno|wine
🥂|přípitek,sekt|champagne,toast,cheers
🍸|koktejl|cocktail
☕|káva,kafe|coffee
🍵|čaj|tea
🥤|nápoj,pití|drink,soda
⚽|fotbal,míč|soccer,football
🏀|basketbal|basketball
🏈|americký fotbal|american football
⚾|baseball|baseball
🎾|tenis|tennis
🏒|hokej|hockey
🏆|pohár,trofej,vítěz|trophy,winner,cup
🥇|zlatá medaile,první místo|gold medal,first
🎯|terč,cíl|target,bullseye,goal
🎮|hra,gamepad|game,controller,video game
🎲|kostka|dice,game
🎵|nota,hudba|note,music
🎶|noty,melodie|notes,music
🎧|sluchátka|headphones
🎤|mikrofon,karaoke|microphone,sing
🎸|kytara|guitar
🎬|klapka,film|clapper,movie,film
📷|fotoaparát,foto|camera,photo
🎨|paleta,malování,umění|palette,art,paint
🎉|oslava,konfety,gratuluji|party popper,celebrate,congrats,tada
🎊|konfety|confetti
🎁|dárek|gift,present
🎈|balónek|balloon
🚗|auto|car
🚕|taxi|taxi
🚌|autobus|bus
🚲|kolo,bicykl|bike,bicycle
🛴|koloběžka|scooter
🚀|raketa,start,spuštění|rocket,launch,ship
✈️|letadlo,let|airplane,flight,plane
🚂|vlak,lokomotiva|train,locomotive
🚢|loď|ship,boat
🏠|dům,domov|house,home
🏢|kancelář,budova|office,building
🏖️|pláž,dovolená|beach,vacation
⛰️|hora|mountain
📍|špendlík,místo,poloha|pin,location,pushpin
🗺️|mapa|map
⌚|hodinky|watch
📱|mobil,telefon|phone,mobile
💻|notebook,laptop,počítač|laptop,computer
🖥️|monitor,počítač|desktop,monitor
⌨️|klávesnice|keyboard
🖱️|myš počítačová|computer mouse
💾|disketa,uložit|floppy,save
💿|cd,disk|cd,disc
📀|dvd|dvd
🔋|baterie|battery
🔌|zástrčka,zásuvka|plug,power
💡|žárovka,nápad|bulb,idea,light
🔦|baterka|flashlight
🔧|klíč,nástroj|wrench,tool
🔨|kladivo|hammer
⚙️|ozubené kolo,nastavení|gear,settings,cog
🧰|bedna s nářadím|toolbox
🔒|zámek,zamčeno|lock,locked
🔓|odemčeno|unlocked
🔑|klíč,heslo|key,password
🛡️|štít,ochrana|shield,security
📧|email,e-mail|email,mail
✉️|obálka,dopis|envelope,letter
📦|balík,krabice|package,box
📅|kalendář,datum|calendar,date
📆|trhací kalendář|tear-off calendar
📌|připínáček,připnout|pushpin,pin
📎|sponka,příloha|paperclip,attachment
📝|poznámky,zápis|memo,notes,write
📄|dokument,stránka|document,page
📁|složka|folder
📂|otevřená složka|open folder
📊|graf,statistiky|chart,graph,stats
📈|graf roste,růst|chart up,growth,increase
📉|graf klesá,pokles|chart down,decrease
📚|knihy,knihovna|books,library
📖|otevřená kniha|open book
🔖|záložka|bookmark
🔍|lupa,hledat|magnifier,search,find
🔎|lupa vpravo,hledat|magnifier right,search
🔗|odkaz,řetěz|link,chain
🧲|magnet|magnet
💰|peníze,pytel peněz|money,money bag
💵|dolary,bankovka|dollar,banknote
💶|eura|euro
💳|karta,platba|credit card,payment
🏷️|štítek,cena|label,tag,price
🛒|nákupní vozík,nákup|cart,shopping
🧾|účtenka,paragon|receipt
⏰|budík,budíček|alarm clock,alarm
⏱️|stopky|stopwatch
⏳|přesýpací hodiny,čekání|hourglass,waiting
🔔|zvonek,upozornění|bell,notification
🔕|bez zvuku,ztlumit|bell off,mute
📢|megafon,oznámení|loudspeaker,announcement
🔊|hlasitě,reproduktor|speaker,loud,volume
🔇|ztlumeno|muted
✅|hotovo,splněno,zaškrtnuto|check,done,yes,complete
☑️|zaškrtávací políčko|checkbox,check
✔️|fajfka|check mark,tick
❌|křížek,špatně,zrušit|cross,no,wrong,cancel
❎|zelený křížek|cross mark button
⛔|zákaz vstupu|no entry,forbidden
🚫|zákaz|prohibited,no
⚠️|varování,pozor|warning,caution
❗|vykřičník|exclamation
❓|otazník,otázka|question
‼️|dva vykřičníky|double exclamation
➕|plus,přidat|plus,add
➖|mínus,odebrat|minus,subtract
➡️|šipka vpravo|right arrow
⬅️|šipka vlevo|left arrow
⬆️|šipka nahoru|up arrow
⬇️|šipka dolů|down arrow
↩️|návrat,zpět|return,back
🔄|obnovit,aktualizovat|refresh,reload,sync
🔁|opakovat|repeat
🔀|náhodně,promíchat|shuffle
▶️|přehrát,play|play
⏸️|pauza|pause
⏹️|stop|stop
🔴|červený kruh|red circle
🟠|oranžový kruh|orange circle
🟡|žlutý kruh|yellow circle
🟢|zelený kruh|green circle
🔵|modrý kruh|blue circle
🟣|fialový kruh|purple circle
⚫|černý kruh|black circle
⚪|bílý kruh|white circle
🏁|cílová vlajka,hotovo|finish flag,chequered flag
🚩|vlajka,červená vlajka|flag,red flag
🏳️|bílá vlajka|white flag
🇨🇿|česko,česká vlajka|czech republic,czechia,flag
🇸🇰|slovensko,slovenská vlajka|slovakia,flag
🇪🇺|evropská unie,eu|european union,eu,flag
🇺🇸|usa,spojené státy|united states,usa,flag
🇬🇧|velká británie,uk|united kingdom,uk,flag
🇩🇪|německo|germany,flag
🇫🇷|francie|france,flag
🇵🇱|polsko|poland,flag
🇦🇹|rakousko|austria,flag
🐞|beruška|ladybug
🧪|zkumavka,experiment|test tube,experiment
🔬|mikroskop,věda|microscope,science
🩺|stetoskop|stethoscope
💊|pilulka,lék|pill,medicine
🧹|koště,úklid|broom,cleanup
🗑️|koš,smazat|trash,delete,bin
🧯|hasicí přístroj|fire extinguisher
🛠️|nástroje,oprava|tools,fix,build
🤷|pokrčení rameny,nevím|shrug,dunno
🤦|facepalm,dlaň na čele|facepalm
🙋|zvednutá ruka,hlásit se|raising hand
🙇|úklona,omluva|bow,sorry
🫡|salutování,pozdrav|salute
🫠|tající,rozplývat se|melting
🥲|úsměv se slzou|smile with tear
😬|škleb,trapas|grimace,awkward
🫣|ostýchavý pohled|peeking
`

interface Entry {
  emoji: string
  cs: string[]
  en: string[]
}

let cache: Entry[] | null = null

function entries(): Entry[] {
  if (cache) return cache
  const list: Entry[] = RAW.trim()
    .split('\n')
    .map((line) => {
      const [emoji = '', cs = '', en = ''] = line.split('|')
      return { emoji, cs: cs.split(','), en: en.split(',') }
    })
  cache = list
  return list
}

/** Dotaz po prefixu `:` nebo `emoji `; `null`, pokud o emoji nejde. */
export function emojiQuery(raw: string): string | null {
  const m = /^(?::\s*|emoji(?:\s+|$))(.*)$/i.exec(raw.trim())
  return m ? (m[1] ?? '') : null
}

/** Skóre shody (nižší je lepší), nebo `null`, když nic nesedí. */
function score(words: string[], tokens: string[]): number | null {
  let total = 0
  for (const t of tokens) {
    let best: number | null = null
    words.forEach((w, i) => {
      // klíčové slovo může mít víc slov („usmívat se“); prefix kteréhokoli slova stačí
      const parts = w.split(' ')
      let s: number | null = null
      if (w === t) s = 0
      else if (w.startsWith(t)) s = 1
      else if (parts.some((p) => p.startsWith(t))) s = 2
      else if (t.length >= 3 && w.includes(t)) s = 4
      if (s !== null) {
        s += Math.min(i, 3) * 0.1
        if (best === null || s < best) best = s
      }
    })
    if (best === null) return null
    total += best
  }
  return total
}

export function emojiSearch(query: string, limit = 8): Entry[] {
  const tokens = norm(query).split(' ').filter(Boolean)
  const all = entries()
  if (!tokens.length) return all.slice(0, limit)
  const scored: { e: Entry; s: number; i: number }[] = []
  all.forEach((e, i) => {
    const s = score([...e.cs, ...e.en].map(norm), tokens)
    if (s !== null) scored.push({ e, s, i })
  })
  scored.sort((a, b) => a.s - b.s || a.i - b.i)
  return scored.slice(0, limit).map((x) => x.e)
}

export function emoji(raw: string, ctx: QuickCtx): QuickResult[] {
  const q = emojiQuery(raw)
  if (q === null) return []
  const cs = ctx.locale.toLowerCase().startsWith('cs')
  return emojiSearch(q).map((e) => {
    const name = (cs ? e.cs[0] : e.en[0]) || e.en[0]
    return {
      title: `${e.emoji}  ${name}`,
      subtitle: (cs ? e.en : e.cs).slice(0, 3).join(', '),
      copy: e.emoji,
    }
  })
}
