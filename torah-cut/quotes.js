// Famous lines from each portion, for the "One quote" page. Edit freely: one line each, as
//   chapter:verse | the Hebrew words, letters only, as the scroll spells them | how it sounds | what it means
// The page burns the words from Sefaria's text of that verse, so the letters here only say which words to use.
// They must match the verse exactly (all were checked against Sefaria on Dec 31, 2026). A * marks a name of God that is
// also an ordinary word or needs its own respectful spelling. Translations are our own, and gender neutral for God.
const LIST = `
Bereshit
1:1 | בראשית ברא אלהים את השמים ואת הארץ | B'reishit bara Elohim eit hashamayim v'eit haaretz | In the beginning God created the heavens and the earth
1:3 | יהי אור ויהי אור | Y'hi or, vay'hi or | "Let there be light," and there was light
1:27 | בצלם אלהים ברא אתו | B'tzelem Elohim bara oto | In the image of God, humanity was created
4:9 | השמר אחי אנכי | Hashomeir achi anochi | Am I my brother's keeper?
Noach
9:13 | את קשתי נתתי בענן | Et kashti natati be-anan | I have set My rainbow in the clouds
8:11 | והנה עלה זית טרף בפיה | V'hinei aleih zayit taraf b'fiha | There in the dove's beak was a fresh olive leaf
6:9 | את האלהים התהלך נח | Et haElohim hit-halech Noach | Noah walked with God
Lech Lecha
12:1 | לך לך מארצך וממולדתך ומבית אביך אל הארץ אשר אראך | Lech l'cha mei-artz'cha umimolad't'cha umibeit avicha el haaretz asher areka | Go forth from your land, your birthplace, and your family's home to the land I will show you
12:2 | והיה ברכה | Veh'yeih b'rachah | Be a blessing
12:3 | ונברכו בך כל משפחת האדמה | V'nivr'chu v'cha kol mishp'chot haadamah | Through you, all the families of the earth will be blessed
15:5 | הבט נא השמימה וספר הכוכבים | Habet na hashamaimah us'for hakochavim | Look up at the sky and count the stars
Vayera
18:14 | היפלא מיהוה דבר | Hayipalei mei-Adonai davar | Is anything too wondrous for Adonai?
18:25 | השפט כל הארץ לא יעשה משפט | Hashofeit kol haaretz lo yaaseh mishpat | Shouldn't the Judge of all the earth act justly?
21:6 | צחק עשה לי אלהים | Tz'chok asah li Elohim | God has brought me laughter
22:1 | ויאמר הנני | Vayomer hineini | And he said, "Here I am"
Chayei Sara
23:4 | גר ותושב אנכי עמכם | Geir v'toshav anochi imachem | I am a stranger and a neighbor among you
24:58 | ותאמר אלך | Vatomer eileich | And she said, "I will go"
24:63 | ויצא יצחק לשוח בשדה | Vayeitzei Yitzchak lasuach basadeh | Isaac went out to reflect in the field
Toldot
27:22 | הקל קול יעקב והידים ידי עשו | Hakol kol Yaakov v'hayadayim y'dei Eisav | The voice is Jacob's voice, but the hands are Esau's hands
26:22 | כי עתה הרחיב יהוה לנו ופרינו בארץ | Ki atah hirchiv Adonai lanu ufarinu vaaretz | Now Adonai has made room for us, and we will flourish in the land
27:28 | ויתן לך האלהים מטל השמים | V'yiten l'cha haElohim mital hashamayim | May God give you the dew of heaven
Vayetzei
28:16 | אכן יש יהוה במקום הזה | Achein yeish Adonai bamakom hazeh | Surely Adonai is in this place
28:17 | מה נורא המקום הזה | Mah nora hamakom hazeh | How awesome is this place!
28:12 | סלם מצב ארצה וראשו מגיע השמימה | Sulam mutzav artzah v'rosho magia hashamaimah | A ladder stood on the ground, and its top reached the sky
28:15 | והנה אנכי עמך ושמרתיך בכל אשר תלך | V'hinei anochi imach ush'marticha b'chol asher teileich | I am with you, and I will protect you wherever you go
Vayishlach
32:29 | כי שרית עם אלהים ועם אנשים ותוכל | Ki sarita im Elohim v'im anashim vatuchal | You have wrestled with God and with people, and you have prevailed
32:27 | לא אשלחך כי אם ברכתני | Lo ashaleichacha ki im beirachtani | I will not let you go unless you bless me
33:10 | ראיתי פניך כראת פני אלהים | Ra-iti fanecha kirot p'nei Elohim | Seeing your face is like seeing the face of God
32:11 | קטנתי מכל החסדים | Katonti mikol hachasadim | I am humbled by all this kindness
Vayeshev
37:16 | את אחי אנכי מבקש | Et achai anochi m'vakeish | I am looking for my brothers
37:19 | הנה בעל החלמות הלזה בא | Hinei baal hachalomot halazeh ba | Here comes that dreamer!
39:2 | ויהי יהוה את יוסף | Vay'hi Adonai et Yosef | Adonai was with Joseph
Miketz
41:16 | אלהים יענה את שלום פרעה | Elohim yaaneh et sh'lom Paroh | God will answer for Pharaoh's well-being
41:38 | הנמצא כזה איש אשר רוח אלהים בו | Hanimtza chazeh ish asher ruach Elohim bo | Could we find another person like this, filled with the spirit of God?
42:21 | אבל אשמים אנחנו על אחינו | Aval asheimim anachnu al achinu | We are truly guilty because of our brother
Vayigash
45:3 | אני יוסף העוד אבי חי | Ani Yosef, ha-od avi chai | I am Joseph. Is my father still alive?
45:5 | כי למחיה שלחני אלהים לפניכם | Ki l'michyah sh'lachani Elohim lifneichem | God sent me ahead of you to save lives
46:4 | אנכי ארד עמך מצרימה | Anochi eireid im'cha Mitzraimah | I Myself will go down to Egypt with you
Vayechi
48:20 | ישמך אלהים כאפרים וכמנשה | Y'simcha Elohim k'Efrayim v'chiM'nasheh | May God make you like Ephraim and Manasseh
48:16 | המלאך הגאל אתי מכל רע יברך את הנערים | Hamalach hago-eil oti mikol ra y'vareich et han'arim | May the angel who saved me from all harm bless these children
49:9 | גור אריה יהודה | Gur aryeih Y'hudah | Judah is a lion cub
50:20 | אלהים חשבה לטבה | Elohim chashavah l'tovah | God meant it for good
Shemot
3:5 | המקום אשר אתה עומד עליו אדמת קדש הוא | Hamakom asher atah omeid alav admat kodesh hu | The place where you are standing is holy ground
3:2 | והנה הסנה בער באש והסנה איננו אכל | V'hinei has'neh bo-eir ba-eish v'has'neh einenu ukal | The bush was burning with fire, but it was not burned up
3:14 | *אהיה אשר *אהיה | Ehyeh asher Ehyeh | I will be what I will be
5:1 | שלח את עמי | Shalach et ami | Let My people go
Vaera
6:7 | ולקחתי אתכם לי לעם | V'lakachti etchem li l'am | I will take you to be My people
6:6 | והוצאתי אתכם מתחת סבלת מצרים | V'hotzeiti etchem mitachat sivlot Mitzrayim | I will free you from the burdens of Egypt
7:16 | שלח את עמי ויעבדני במדבר | Shalach et ami v'yaavduni bamidbar | Let My people go, so they may serve Me in the wilderness
8:15 | אצבע אלהים הוא | Etzba Elohim hi | It is the finger of God
Bo
13:8 | והגדת לבנך ביום ההוא | V'higadta l'vincha bayom hahu | Tell your child on that day
10:9 | בנערינו ובזקנינו נלך | Binareinu uvizkeineinu neileich | We will all go, young and old
10:23 | ולכל בני ישראל היה אור במושבתם | Ul'chol b'nei Yisrael hayah or b'mosh'votam | All the Israelites had light in their homes
12:14 | והיה היום הזה לכם לזכרון | V'hayah hayom hazeh lachem l'zikaron | This day will be one for you to remember
Beshalach
15:11 | מי כמכה באלם יהוה | Mi chamochah ba-eilim Adonai | Who is like You, Adonai, among all that people worship?
15:2 | עזי וזמרת יה ויהי לי לישועה | Ozi v'zimrat Yah vay'hi li lishuah | Yah is my strength and my song, and has saved me
14:15 | דבר אל בני ישראל ויסעו | Dabeir el b'nei Yisrael v'yisa-u | Tell the Israelites to move forward
15:20 | ותקח מרים הנביאה אחות אהרן את התף בידה | Vatikach Miryam han'viah achot Aharon et hatof b'yadah | Miriam the prophet, Aaron's sister, took a drum in her hand
Yitro
20:2 | אנכי יהוה אלהיך | Anochi Adonai Elohecha | I am Adonai your God
19:6 | ואתם תהיו לי ממלכת כהנים וגוי קדוש | V'atem tih'yu li mamlechet kohanim v'goy kadosh | You will be My nation of priests and a holy people
20:8 | זכור את יום השבת לקדשו | Zachor et yom haShabbat l'kad'sho | Remember the day of Shabbat and keep it holy
20:12 | כבד את אביך ואת אמך | Kabeid et avicha v'et imecha | Honor your father and your mother
Mishpatim
24:7 | כל אשר דבר יהוה נעשה ונשמע | Kol asher diber Adonai naaseh v'nishma | All that Adonai has said, we will do and we will understand
23:9 | ואתם ידעתם את נפש הגר | V'atem y'datem et nefesh hageir | You know how it feels to be a stranger
23:7 | מדבר שקר תרחק | Mid'var sheker tirchak | Keep far away from a lie
23:2 | לא תהיה אחרי רבים לרעת | Lo tih'yeh acharei rabim l'ra-ot | Do not follow the crowd to do wrong
Terumah
25:8 | ועשו לי מקדש ושכנתי בתוכם | V'asu li mikdash v'shachanti b'tocham | Make Me a holy place, and I will dwell among them
25:2 | מאת כל איש אשר ידבנו לבו | Mei-eit kol ish asher yid'venu libo | From every person whose heart moves them to give
25:20 | ופניהם איש אל אחיו | Ufneihem ish el achiv | They faced one another
25:11 | מבית ומחוץ תצפנו | Mibayit umichutz t'tzapenu | Cover it with gold, inside and out
Tetzaveh
27:20 | להעלת נר תמיד | L'haalot neir tamid | To keep a light burning always
28:2 | לכבוד ולתפארת | L'chavod ul'tifaret | For dignity and for beauty
29:45 | ושכנתי בתוך בני ישראל | V'shachanti b'toch b'nei Yisrael | I will dwell among the people of Israel
Ki Tisa
34:6 | יהוה יהוה *אל רחום וחנון ארך אפים ורב חסד ואמת | Adonai, Adonai, El rachum v'chanun, erech apayim v'rav chesed ve-emet | Adonai, Adonai, God of compassion and grace, slow to anger, full of kindness and truth
31:16 | ושמרו בני ישראל את השבת | V'sham'ru v'nei Yisrael et haShabbat | The people of Israel shall keep Shabbat
33:14 | פני ילכו והנחתי לך | Panai yeileichu vahanichoti lach | My presence will go with you, and I will give you rest
33:18 | הראני נא את כבדך | Hareini na et k'vodecha | Please, let me see Your glory
Vayakhel
35:5 | כל נדיב לבו יביאה | Kol n'div libo y'vi-eha | Everyone with a generous heart shall bring a gift
35:31 | וימלא אתו רוח אלהים בחכמה בתבונה ובדעת | Vay'malei oto ruach Elohim b'chochmah bit'vunah uv'daat | God filled the artist with a divine spirit of wisdom, understanding, and knowledge
35:25 | וכל אשה חכמת לב בידיה טוו | V'chol ishah chochmat lev b'yadeha tavu | Every woman with a wise heart spun with her own hands
Pekudei
39:43 | ויברך אתם משה | Vay'varech otam Moshe | And Moses blessed them
40:33 | ויכל משה את המלאכה | Vay'chal Moshe et ham'lachah | Moses finished the work
40:34 | וכבוד יהוה מלא את המשכן | Uch'vod Adonai malei et hamishkan | The glory of Adonai filled the Tabernacle
Vayikra
1:1 | ויקרא אל משה | Vayikra el Moshe | God called to Moses
2:13 | על כל קרבנך תקריב מלח | Al kol korban'cha takriv melach | Bring salt with all of your offerings
5:23 | והשיב את הגזלה אשר גזל | V'heishiv et hag'zeilah asher gazal | Give back what was stolen
Tzav
6:6 | אש תמיד תוקד על המזבח לא תכבה | Eish tamid tukad al hamizbei-ach, lo tichbeh | A fire shall always burn on the altar. It shall not go out
7:12 | אם על תודה יקריבנו | Im al todah yakrivenu | If the offering is brought to give thanks
Shmini
10:10 | ולהבדיל בין הקדש ובין החל | Ul'havdil bein hakodesh uvein hachol | To separate the holy from the everyday
11:44 | והתקדשתם והייתם קדשים | V'hitkadishtem vih'yitem k'doshim | Make yourselves holy, and you will be holy
10:3 | וידם אהרן | Vayidom Aharon | And Aaron was silent
9:23 | וירא כבוד יהוה אל כל העם | Vayeira ch'vod Adonai el kol haam | The glory of Adonai appeared to all the people
Tazria
12:6 | ובמלאת ימי טהרה | Uvimlot y'mei tohorah | When the days of becoming pure are complete
13:6 | וכבס בגדיו וטהר | V'chibes b'gadav v'taheir | Then they wash their clothes and are pure
Metzora
14:7 | ושלח את הצפר החיה על פני השדה | V'shilach et hatzipor hachayah al p'nei hasadeh | Set the living bird free in the open field
14:2 | זאת תהיה תורת המצרע ביום טהרתו | Zot tih'yeh torat ham'tzora b'yom tohorato | This is the teaching for a person with tzara'at on the day of becoming pure
14:20 | וכפר עליו הכהן וטהר | V'chiper alav hakohein v'taheir | The priest makes atonement for them, and they are pure
Achrei Mot
16:30 | כי ביום הזה יכפר עליכם לטהר אתכם | Ki vayom hazeh y'chapeir aleichem l'taheir etchem | On this day atonement is made for you, to purify you
18:5 | אשר יעשה אתם האדם וחי בהם | Asher yaaseh otam haadam vachai bahem | Follow these laws, and live by them
16:31 | שבת שבתון היא לכם | Shabbat Shabbaton hi lachem | It is a Shabbat of complete rest for you
Kedoshim
19:18 | ואהבת לרעך כמוך | V'ahavta l'rei-acha kamocha | Love your neighbor as yourself
19:2 | קדשים תהיו | K'doshim tih'yu | You shall be holy
19:16 | לא תעמד על דם רעך | Lo taamod al dam rei-echa | Do not stand by while your neighbor is in danger
19:34 | ואהבת לו כמוך | V'ahavta lo kamocha | Love the stranger as yourself
Emor
22:32 | ונקדשתי בתוך בני ישראל | V'nikdashti b'toch b'nei Yisrael | I will be made holy among the people of Israel
24:22 | משפט אחד יהיה לכם | Mishpat echad yih'yeh lachem | There shall be one law for all of you
23:40 | ושמחתם לפני יהוה אלהיכם | Us'machtem lifnei Adonai Eloheichem | Rejoice before Adonai your God
23:42 | בסכת תשבו שבעת ימים | Basukot teish'vu shivat yamim | Live in sukkot for seven days
Behar
25:10 | וקראתם דרור בארץ לכל ישביה | Uk'ratem d'ror baaretz l'chol yosh'veha | Proclaim liberty throughout the land to all who live there
25:23 | כי לי הארץ כי גרים ותושבים אתם עמדי | Ki li haaretz, ki geirim v'toshavim atem imadi | The land is Mine. You are strangers and guests with Me
25:17 | ולא תונו איש את עמיתו | V'lo tonu ish et amito | Do not wrong one another
25:36 | וחי אחיך עמך | V'chei achicha imach | Let your neighbor live beside you
Bechukotai
26:6 | ונתתי שלום בארץ | V'natati shalom baaretz | I will bring peace to the land
26:12 | והתהלכתי בתוככם | V'hit-halachti b'toch'chem | I will walk among you
26:13 | ואולך אתכם קוממיות | Va-oleich etchem kom'miyut | I made you walk with your heads held high
Bamidbar
1:2 | שאו את ראש כל עדת בני ישראל | S'u et rosh kol adat b'nei Yisrael | Count the whole community of Israel (literally, "lift up their heads")
2:2 | איש על דגלו באתת לבית אבתם | Ish al diglo v'otot l'veit avotam | Each person by their flag, under the banner of their family
Nasso
6:24 | יברכך יהוה וישמרך | Y'varech'cha Adonai v'yishm'recha | May Adonai bless you and protect you
6:25 | יאר יהוה פניו אליך ויחנך | Ya-eir Adonai panav eilecha vichuneka | May Adonai's face shine on you with grace
6:26 | ישא יהוה פניו אליך וישם לך שלום | Yisa Adonai panav eilecha v'yaseim l'cha shalom | May Adonai's face turn toward you and give you peace
Beha'alotcha
12:13 | *אל נא רפא נא לה | El na r'fa na lah | Please, God, please heal her
10:35 | ויהי בנסע הארן ויאמר משה | Vay'hi binso-a haaron vayomer Moshe | When the Ark set out, Moses would say
11:29 | ומי יתן כל עם יהוה נביאים | Umi yitein kol am Adonai n'vi-im | If only all of Adonai's people were prophets!
8:2 | בהעלתך את הנרת | B'haalot'cha et haneirot | When you light the lamps
Sh'lach
14:20 | סלחתי כדברך | Salachti kidvarecha | I forgive, as you have asked
13:30 | עלה נעלה וירשנו אתה כי יכול נוכל לה | Aloh naaleh v'yarashnu otah ki yachol nuchal lah | Let us go up and take the land. We can surely do it!
15:39 | וראיתם אתו וזכרתם את כל מצות יהוה | Ur'item oto uz'chartem et kol mitzvot Adonai | When you see it, you will remember all the mitzvot of Adonai
14:7 | טובה הארץ מאד מאד | Tovah haaretz m'od m'od | The land is very, very good
Korach
16:3 | כי כל העדה כלם קדשים | Ki chol ha-eidah kulam k'doshim | The whole community is holy, every one of them
17:23 | ויצץ ציץ ויגמל שקדים | Vayatzeitz tzitz vayigmol sh'keidim | It blossomed with flowers and grew almonds
16:22 | האיש אחד יחטא ועל כל העדה תקצף | Ha-ish echad yecheta v'al kol ha-eidah tiktzof | If one person sins, will You be angry with the whole community?
Chukat
21:17 | עלי באר ענו לה | Ali v'eir, enu lah | Rise up, O well! Sing to it!
20:8 | ודברתם אל הסלע | V'dibartem el hasela | Speak to the rock
19:2 | זאת חקת התורה | Zot chukat haTorah | This is the law of the Torah
Balak
24:5 | מה טבו אהליך יעקב משכנתיך ישראל | Mah tovu ohalecha Yaakov, mishk'notecha Yisrael | How lovely are your tents, O Jacob, your homes, O Israel!
23:9 | הן עם לבדד ישכן | Hen am l'vadad yishkon | They are a people that lives apart
24:17 | דרך כוכב מיעקב | Darach kochav miYaakov | A star rises from Jacob
22:28 | ויפתח יהוה את פי האתון | Vayiftach Adonai et pi haaton | Adonai opened the donkey's mouth
Pinchas
27:7 | כן בנות צלפחד דברת | Kein b'not Tz'lofchad dov'rot | The daughters of Zelophehad are right
25:12 | הנני נתן לו את בריתי שלום | Hin'ni notein lo et b'riti shalom | I am giving My covenant of peace
27:18 | איש אשר רוח בו | Ish asher ruach bo | A person filled with spirit
Matot
30:3 | לא יחל דברו ככל היצא מפיו יעשה | Lo yacheil d'varo, k'chol hayotzei mipiv yaaseh | They must not break their word. They must do all that they said
32:6 | האחיכם יבאו למלחמה ואתם תשבו פה | Ha-acheichem yavo-u lamilchamah v'atem teish'vu foh | Will your family go to war while you sit here?
32:22 | והייתם נקיים מיהוה ומישראל | Vih'yitem n'kiyim mei-Adonai umiYisrael | You will be clear before Adonai and before Israel
Masei
33:1 | אלה מסעי בני ישראל | Eileh masei v'nei Yisrael | These are the journeys of the people of Israel
35:34 | כי אני יהוה שכן בתוך בני ישראל | Ki ani Adonai shochein b'toch b'nei Yisrael | I, Adonai, dwell among the people of Israel
35:11 | ערי מקלט תהיינה לכם | Arei miklat tih'yenah lachem | You shall have cities of safety
Devarim
1:17 | כקטן כגדל תשמעון | Kakaton kagadol tishma-un | Listen to the small and the great alike
1:6 | רב לכם שבת בהר הזה | Rav lachem shevet bahar hazeh | You have stayed at this mountain long enough
1:29 | לא תערצון ולא תיראון | Lo taartzun v'lo tir'un | Do not be terrified, and do not be afraid
Vaetchanan
6:4 | שמע ישראל יהוה אלהינו יהוה אחד | Sh'ma Yisrael, Adonai Eloheinu, Adonai echad | Hear, O Israel: Adonai is our God, Adonai is one
6:5 | ואהבת את יהוה אלהיך בכל לבבך | V'ahavta eit Adonai Elohecha b'chol l'vav'cha | Love Adonai your God with all your heart
6:7 | ושננתם לבניך ודברת בם | V'shinantam l'vanecha v'dibarta bam | Teach them to your children, and talk about them
4:4 | ואתם הדבקים ביהוה אלהיכם חיים כלכם היום | V'atem had'veikim b'Adonai Eloheichem chayim kul'chem hayom | You who hold fast to Adonai your God are all alive today
Eikev
8:3 | כי לא על הלחם לבדו יחיה האדם | Ki lo al halechem l'vado yich'yeh haadam | People do not live on bread alone
8:10 | ואכלת ושבעת וברכת | V'achalta v'savata uveirachta | Eat, be full, and give thanks
10:19 | ואהבתם את הגר | Vaahavtem et hageir | Love the stranger
10:12 | מה יהוה אלהיך שאל מעמך | Mah Adonai Elohecha sho-eil mei-imach | What does Adonai your God ask of you?
Re'eh
11:26 | ראה אנכי נתן לפניכם היום ברכה וקללה | R'eih anochi notein lifneichem hayom b'rachah uk'lalah | See, I set before you today a blessing and a curse
15:8 | פתח תפתח את ידך | Patoach tiftach et yad'cha | Open your hand wide
16:14 | ושמחת בחגך | V'samachta b'chagecha | Rejoice in your festival
14:1 | בנים אתם ליהוה אלהיכם | Banim atem l'Adonai Eloheichem | You are children of Adonai your God
Shoftim
16:20 | צדק צדק תרדף | Tzedek tzedek tirdof | Justice, justice you shall pursue
18:13 | תמים תהיה עם יהוה אלהיך | Tamim tih'yeh im Adonai Elohecha | Be wholehearted with Adonai your God
20:19 | כי האדם עץ השדה | Ki haadam eitz hasadeh | Is a tree of the field a human being?
Ki Teitzei
22:3 | לא תוכל להתעלם | Lo tuchal l'hitaleim | You must not look away
24:18 | וזכרת כי עבד היית במצרים | V'zacharta ki eved hayita b'Mitzrayim | Remember that you were enslaved in Egypt
22:7 | שלח תשלח את האם | Shalei-ach t'shalach et ha-eim | Let the mother bird go free
25:15 | אבן שלמה וצדק יהיה לך | Even sh'leimah vatzedek yih'yeh lach | Your weights must be honest and fair
Ki Tavo
28:6 | ברוך אתה בבאך וברוך אתה בצאתך | Baruch atah b'vo-echa uvaruch atah b'tzeitecha | Blessed are you when you come in, and blessed are you when you go out
26:5 | ארמי אבד אבי | Arami oveid avi | My ancestor was a wandering Aramean
26:11 | ושמחת בכל הטוב | V'samachta v'chol hatov | Rejoice in all that is good
Nitzavim
30:19 | ובחרת בחיים | Uvacharta bachayim | Choose life
30:12 | לא בשמים הוא | Lo vashamayim hi | It is not in heaven
29:9 | אתם נצבים היום כלכם | Atem nitzavim hayom kul'chem | You are standing here today, all of you
30:14 | כי קרוב אליך הדבר מאד | Ki karov eilecha hadavar m'od | It is very close to you
Vayeilech
31:6 | חזקו ואמצו | Chizku v'imtzu | Be strong and brave
31:19 | כתבו לכם את השירה הזאת | Kitvu lachem et hashirah hazot | Write down this song
31:12 | הקהל את העם האנשים והנשים והטף | Hakheil et haam, haanashim v'hanashim v'hataf | Gather the people: men, women, and children
Ha'Azinu
32:1 | האזינו השמים ואדברה | Haazinu hashamayim vaadabeirah | Listen, O heavens, and I will speak
32:2 | תזל כטל אמרתי | Tizal katal imrati | May my words flow like dew
32:7 | זכר ימות עולם | Z'chor y'mot olam | Remember the days of long ago
32:11 | כנשר יעיר קנו | K'nesher ya-ir kino | Like an eagle that stirs up its nest
V'Zot HaBerachah
33:4 | תורה צוה לנו משה מורשה קהלת יעקב | Torah tzivah lanu Moshe, morashah k'hilat Yaakov | Moses gave us the Torah, the heritage of the community of Jacob
34:10 | ולא קם נביא עוד בישראל כמשה | V'lo kam navi od b'Yisrael k'Moshe | No prophet like Moses ever arose again in Israel
33:29 | אשריך ישראל מי כמוך | Ashrecha Yisrael, mi chamocha | How happy you are, O Israel! Who is like you?
`;

export const QUOTES = {};
let name = '';
for (const line of LIST.trim().split('\n')) {
  const [at, hebrew, sound, meaning] = line.split(' | ');
  if (!hebrew) { name = line.trim(); QUOTES[name] = []; continue; }
  QUOTES[name].push({ at: at.split(':').map(Number), hebrew, sound, meaning });
}
