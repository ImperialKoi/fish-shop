// Every word on the site that is not about one product. Order: English, French, Spanish, Russian.
export const LANGS = ['en', 'fr', 'es', 'ru'] as const;
export type Lang = (typeof LANGS)[number];
export const isLang = (x: string): x is Lang => (LANGS as readonly string[]).includes(x);
export const LANG_NAME: Record<Lang, string> = { en: 'English', fr: 'Français', es: 'Español', ru: 'Русский' };
/** The address of a page in a language: English has no prefix, exactly as on the old shop. */
export const href = (lang: Lang, path: string) => (lang === 'en' ? path : path === '/' ? `/${lang}` : `/${lang}${path}`);

export const BRAND = 'Marine Color';
export const EBAY = 'https://www.ebay.com/str/reefshops';

const W = {
  skip: ['Skip to content', 'Aller au contenu', 'Saltar al contenido', 'Перейти к содержанию'],
  shop: ['Shop', 'Boutique', 'Tienda', 'Магазин'],
  manual: ['Manual', 'Manuel', 'Manual', 'Схемы'],
  search: ['Search', 'Recherche', 'Buscar', 'Поиск'],
  cart: ['Cart', 'Panier', 'Carrito', 'Корзина'],
  menu: ['Main menu', 'Menu principal', 'Menú principal', 'Главное меню'],
  here: ['You are here', 'Vous êtes ici', 'Está aquí', 'Вы здесь'],
  home: ['Home', 'Accueil', 'Inicio', 'Главная'],

  // landing page
  h1: ['Keep the reef running.', 'Faites vivre le récif.', 'Mantenga vivo el arrecife.', 'Чтобы риф жил.'],
  lede: ['Spare parts for aquarium filters, pumps, skimmers and lights. Free shipping worldwide.', "Pièces détachées pour filtres, pompes, écumeurs et éclairages d'aquarium. Livraison gratuite dans le monde entier.", 'Repuestos para filtros, bombas, skimmers e iluminación de acuario. Envío gratis a todo el mundo.', 'Запчасти для аквариумных фильтров, помп, скиммеров и светильников. Бесплатная доставка по всему миру.'],
  find: ['Find your part', 'Trouver ma pièce', 'Buscar mi pieza', 'Найти деталь'],
  blue: ['Under blue light, corals make their own colour.', 'Sous la lumière bleue, les coraux créent leur propre couleur.', 'Bajo la luz azul, los corales crean su propio color.', 'В синем свете кораллы светятся сами.'],
  h2: ['Down to the last part.', "Jusqu'à la dernière pièce.", 'Hasta la última pieza.', 'До последней детали.'],
  filterIs: ['A SUNSUN HW-303B canister filter. Everything with a price can be bought on its own.', "Un filtre externe SUNSUN HW-303B. Tout ce qui porte un prix s'achète séparément.", 'Un filtro exterior SUNSUN HW-303B. Todo lo que lleva precio se compra por separado.', 'Внешний фильтр SUNSUN HW-303B. Всё, у чего есть цена, можно купить отдельно.'],
  h3: ['Even this one.', 'Même celle-ci.', 'Incluso esta.', 'Даже эта.'],
  shaftIs: ['A ceramic shaft. When it wears, the whole filter rattles.', "Un axe en céramique. Quand il s'use, tout le filtre vibre.", 'Un eje de cerámica. Cuando se desgasta, vibra todo el filtro.', 'Керамическая ось. Когда она изнашивается, гремит весь фильтр.'],
  h4: ['What does the label say?', "Que dit l'étiquette ?", '¿Qué dice la etiqueta?', 'Что написано на этикетке?'],
  typeModel: ['Type the model number printed on your machine', 'Saisissez le numéro de modèle imprimé sur votre appareil', 'Escriba el número de modelo impreso en su aparato', 'Введите номер модели, указанный на устройстве'],
  forExample: ['For example', 'Par exemple', 'Por ejemplo', 'Например'],
  naming: ['Listings that name {m}', 'Articles qui citent {m}', 'Artículos que mencionan {m}', 'Товары, где указана модель {m}'],
  noModel: ['No listing names that model. Write to us and we will look.', "Aucun article ne cite ce modèle. Écrivez-nous et nous chercherons.", 'Ningún artículo menciona ese modelo. Escríbanos y lo buscaremos.', 'Ни в одном товаре эта модель не указана. Напишите нам, и мы поищем.'],
  everything: ['Everything in the shop', 'Toute la boutique', 'Toda la tienda', 'Весь магазин'],
  allOf: ['See all', 'Tout voir', 'Ver todo', 'Показать все'],
  proof: ['74,000+ items sold on eBay, with 99.6% positive feedback', 'Plus de 74 000 articles vendus sur eBay, avec 99,6 % d’évaluations positives', 'Más de 74 000 artículos vendidos en eBay, con un 99,6 % de votos positivos', 'Более 74 000 проданных товаров на eBay, 99,6 % положительных отзывов'],
  takenApart: ['Machines, taken apart', 'Les appareils, démontés', 'Las máquinas, por dentro', 'Устройства в разборе'],

  // buying
  add: ['Add to cart', 'Ajouter au panier', 'Añadir al carrito', 'В корзину'],
  addShort: ['Add', 'Ajouter', 'Añadir', 'В корзину'],
  added: ['Added', 'Ajouté', 'Añadido', 'Добавлено'],
  viewCart: ['View cart', 'Voir le panier', 'Ver el carrito', 'Открыть корзину'],
  choose: ['Choose', 'Choisir', 'Elegir', 'Выбрать'],
  option: ['Option', 'Option', 'Opción', 'Вариант'],
  qty: ['Quantity', 'Quantité', 'Cantidad', 'Количество'],
  less: ['One fewer', 'Un de moins', 'Uno menos', 'Меньше'],
  more: ['One more', 'Un de plus', 'Uno más', 'Больше'],
  from: ['From', 'Dès', 'Desde', 'От'],
  inStock: ['In stock', 'En stock', 'En stock', 'В наличии'],
  lastFew: ['Only {n} left', 'Plus que {n}', 'Solo quedan {n}', 'Осталось: {n}'],
  soldOut: ['Sold out', 'Épuisé', 'Agotado', 'Нет в наличии'],
  noPrice: ['Price unavailable right now', 'Prix indisponible pour le moment', 'Precio no disponible en este momento', 'Цена сейчас недоступна'],
  freeShip: ['Free shipping worldwide', 'Livraison gratuite dans le monde entier', 'Envío gratis a todo el mundo', 'Бесплатная доставка по всему миру'],
  packed: ['Packed within two business days. Tracked delivery usually takes 7–14 business days to the US, UK, EU, Canada and Australia, and a little longer elsewhere.', 'Préparé sous deux jours ouvrés. La livraison suivie prend en général 7 à 14 jours ouvrés vers les États-Unis, le Royaume-Uni, l’UE, le Canada et l’Australie, un peu plus ailleurs.', 'Preparado en dos días hábiles. La entrega con seguimiento suele tardar de 7 a 14 días hábiles a EE. UU., Reino Unido, UE, Canadá y Australia, y algo más a otros destinos.', 'Упаковка в течение двух рабочих дней. Доставка с отслеживанием обычно занимает 7–14 рабочих дней в США, Великобританию, ЕС, Канаду и Австралию, в другие страны немного дольше.'],
  duties: ['Import duties and VAT are not included. Your country may charge them on delivery.', 'Droits de douane et TVA non compris. Votre pays peut les facturer à la livraison.', 'No incluye aranceles ni IVA de importación. Su país puede cobrarlos en la entrega.', 'Пошлины и НДС не включены. Их может взимать ваша страна при получении.'],
  returns30: ['Unused items can be returned within 30 days.', 'Les articles non utilisés peuvent être retournés sous 30 jours.', 'Los artículos sin usar se pueden devolver en un plazo de 30 días.', 'Неиспользованный товар можно вернуть в течение 30 дней.'],
  models: ['Models in this listing', 'Modèles cités', 'Modelos mencionados', 'Модели в описании'],
  checkLabel: ['Check these against the label on your machine before you order. If they do not match exactly, ask us first.', "Comparez avec l'étiquette de votre appareil avant de commander. En cas de doute, demandez-nous d'abord.", 'Compárelos con la etiqueta de su aparato antes de pedir. Si no coinciden exactamente, consúltenos primero.', 'Сверьте их с этикеткой устройства перед заказом. Если есть расхождения, сначала спросите нас.'],
  details: ['Details', 'Détails', 'Detalles', 'Описание'],
  specs: ['Specifications', 'Caractéristiques', 'Especificaciones', 'Характеристики'],
  listed: ['Full listing title', "Titre complet de l'annonce", 'Título completo del anuncio', 'Полное название'],
  delivery: ['Delivery and returns', 'Livraison et retours', 'Envío y devoluciones', 'Доставка и возврат'],
  whereGoes: ['Where it goes', 'Où elle se place', 'Dónde va', 'Где она стоит'],
  seeInside: ['See it in the machine', "La voir dans l'appareil", 'Verla en la máquina', 'Показать в устройстве'],
  sameMachine: ['Other parts for the same machine', 'Autres pièces pour le même appareil', 'Otras piezas para la misma máquina', 'Другие детали к этому устройству'],
  alsoLike: ['More like this', 'Dans la même famille', 'Más como este', 'Похожие товары'],
  uvTitle: ['UV-C light burns skin and eyes', 'Les UV-C brûlent la peau et les yeux', 'La luz UV-C quema la piel y los ojos', 'Свет UV-C обжигает кожу и глаза'],
  uvText: ['Unplug the machine before you open it. Never look at a lit lamp, and never run one outside its housing.', "Débranchez l'appareil avant de l'ouvrir. Ne regardez jamais une lampe allumée et ne l'allumez jamais hors de son boîtier.", 'Desenchufe el aparato antes de abrirlo. No mire nunca una lámpara encendida ni la encienda fuera de su carcasa.', 'Отключите устройство от сети перед вскрытием. Не смотрите на горящую лампу и не включайте её вне корпуса.'],
  photo: ['Photo {n}', 'Photo {n}', 'Foto {n}', 'Фото {n}'],

  // shop lists
  category: ['Category', 'Catégorie', 'Categoría', 'Категория'],
  brand: ['Brand', 'Marque', 'Marca', 'Марка'],
  price: ['Price', 'Prix', 'Precio', 'Цена'],
  sort: ['Sort by', 'Trier par', 'Ordenar por', 'Сортировка'],
  sortShop: ['Our order', 'Notre ordre', 'Nuestro orden', 'По умолчанию'],
  sortLow: ['Price, low to high', 'Prix croissant', 'Precio: de menor a mayor', 'Сначала дешевле'],
  sortHigh: ['Price, high to low', 'Prix décroissant', 'Precio: de mayor a menor', 'Сначала дороже'],
  sortName: ['Name', 'Nom', 'Nombre', 'По названию'],
  filters: ['Filters', 'Filtres', 'Filtros', 'Фильтры'],
  clear: ['Clear all', 'Tout effacer', 'Borrar todo', 'Сбросить'],
  showAll: ['Show all', 'Tout afficher', 'Mostrar todo', 'Показать все'],
  showFewer: ['Show fewer', 'Réduire', 'Mostrar menos', 'Свернуть'],
  modelFilter: ['Model number', 'Numéro de modèle', 'Número de modelo', 'Номер модели'],
  nothing: ['Nothing matches. Try fewer filters.', 'Aucun résultat. Essayez avec moins de filtres.', 'Sin resultados. Pruebe con menos filtros.', 'Ничего не найдено. Уберите часть фильтров.'],
  searchHint: ['A part, a brand or a model number', 'Une pièce, une marque ou un numéro de modèle', 'Una pieza, una marca o un número de modelo', 'Деталь, марка или номер модели'],
  noResults: ['Nothing found for “{q}”. Check the spelling, or write to us and we will look.', 'Aucun résultat pour « {q} ». Vérifiez l’orthographe ou écrivez-nous et nous chercherons.', 'No hay resultados para «{q}». Revise la ortografía o escríbanos y lo buscaremos.', 'По запросу «{q}» ничего не найдено. Проверьте написание или напишите нам, и мы поищем.'],
  writeUs: ['Write to us', 'Nous écrire', 'Escribirnos', 'Написать нам'],

  // cart
  emptyCart: ['Your cart is empty.', 'Votre panier est vide.', 'Su carrito está vacío.', 'Корзина пуста.'],
  goShop: ['Go to the shop', 'Aller à la boutique', 'Ir a la tienda', 'Перейти в магазин'],
  remove: ['Remove', 'Retirer', 'Quitar', 'Удалить'],
  subtotal: ['Subtotal', 'Sous-total', 'Subtotal', 'Подытог'],
  shipping: ['Shipping', 'Livraison', 'Envío', 'Доставка'],
  total: ['Total', 'Total', 'Total', 'Итого'],
  free: ['Free', 'Gratuite', 'Gratis', 'Бесплатно'],
  loading: ['Asking the shop for prices…', 'Demande des prix à la boutique…', 'Consultando los precios…', 'Запрашиваем цены…'],
  cartError: ['The shop did not answer. Your cart is safe; please try again.', "La boutique n'a pas répondu. Votre panier est conservé, veuillez réessayer.", 'La tienda no ha respondido. Su carrito está a salvo; inténtelo de nuevo.', 'Магазин не ответил. Корзина сохранена, попробуйте ещё раз.'],
  retry: ['Try again', 'Réessayer', 'Reintentar', 'Повторить'],
  updated: ['Your cart was updated to match what is available.', 'Votre panier a été ajusté selon le stock.', 'Hemos ajustado el carrito a lo disponible.', 'Корзина обновлена по наличию.'],
  preview: ['This is a preview of the new site. Checkout is switched off, so nothing can be ordered here.', 'Ceci est un aperçu du nouveau site. Le paiement est désactivé : rien ne peut être commandé ici.', 'Esta es una vista previa del nuevo sitio. El pago está desactivado: aquí no se puede pedir nada.', 'Это предварительная версия сайта. Оплата отключена, заказать ничего нельзя.'],
  payNote: ['You pay on PayPal, by balance or card. Your card details never reach this site.', 'Vous payez sur PayPal, avec votre solde ou par carte. Vos données bancaires ne passent jamais par ce site.', 'El pago se hace en PayPal, con saldo o tarjeta. Los datos de su tarjeta nunca llegan a este sitio.', 'Оплата через PayPal, с баланса или картой. Данные карты не попадают на этот сайт.'],
  payError: ['PayPal could not finish the payment. You have not been charged twice; please try again or write to us.', "PayPal n'a pas pu terminer le paiement. Veuillez réessayer ou nous écrire.", 'PayPal no pudo completar el pago. Inténtelo de nuevo o escríbanos.', 'PayPal не смог завершить оплату. Попробуйте ещё раз или напишите нам.'],
  payLoad: ['PayPal could not load. Please refresh the page.', "PayPal n'a pas pu se charger. Veuillez actualiser la page.", 'No se pudo cargar PayPal. Actualice la página.', 'Не удалось загрузить PayPal. Обновите страницу.'],

  // manual
  manualIntro: ['Real machines, drawn part by part. Take one apart, find the piece that wore out, and see its price.', "De vrais appareils, dessinés pièce par pièce. Démontez-les, trouvez la pièce usée et voyez son prix.", 'Máquinas reales, dibujadas pieza a pieza. Desmóntelas, encuentre la pieza gastada y vea su precio.', 'Настоящие устройства, нарисованные по деталям. Разберите их, найдите изношенную деталь и узнайте цену.'],
  takeApart: ['Take apart', 'Démonter', 'Desmontar', 'Разобрать'],
  putBack: ['Put together', 'Remonter', 'Montar', 'Собрать'],
  wrong: ["What's wrong?", 'Quel est le problème ?', '¿Qué le pasa?', 'Что случилось?'],
  parts: ['Parts', 'Pièces', 'Piezas', 'Детали'],
  notAlone: ['Not sold alone', 'Non vendue seule', 'No se vende sola', 'Отдельно не продаётся'],
  dragTurn: ['Drag sideways to turn it. Press a part to name it.', 'Faites glisser pour tourner. Touchez une pièce pour la nommer.', 'Arrastre para girar. Pulse una pieza para ver su nombre.', 'Потяните в сторону, чтобы повернуть. Нажмите на деталь, чтобы узнать её название.'],
  no3d: ['This device cannot show the 3D drawing. The parts and prices are all listed here.', "Cet appareil ne peut pas afficher le dessin 3D. Les pièces et les prix figurent tous ici.", 'Este dispositivo no puede mostrar el dibujo 3D. Las piezas y los precios están todos aquí.', 'Это устройство не показывает 3D. Все детали и цены есть в списке.'],
  wholeMachine: ['The whole machine', "L'appareil complet", 'La máquina completa', 'Устройство целиком'],
  drawingNote: ['Drawn from product photos and published sizes. Compare the shape, but measure your own part before you order.', 'Dessiné d’après des photos et des cotes publiées. Comparez la forme, mais mesurez votre pièce avant de commander.', 'Dibujado a partir de fotos y medidas publicadas. Compare la forma, pero mida su pieza antes de pedir.', 'Нарисовано по фото и опубликованным размерам. Сравнивайте форму, но измерьте свою деталь перед заказом.'],

  // forms
  name: ['Your name', 'Votre nom', 'Su nombre', 'Ваше имя'],
  email: ['Your email', 'Votre e-mail', 'Su correo electrónico', 'Ваш email'],
  orderNo: ['Order number, if you have one', 'Numéro de commande, si vous en avez un', 'Número de pedido, si lo tiene', 'Номер заказа, если есть'],
  message: ['Message', 'Message', 'Mensaje', 'Сообщение'],
  send: ['Send', 'Envoyer', 'Enviar', 'Отправить'],
  sent: ['Sent. We usually reply within one business day.', 'Envoyé. Nous répondons en général sous un jour ouvré.', 'Enviado. Solemos responder en un día hábil.', 'Отправлено. Обычно отвечаем в течение рабочего дня.'],
  sendFail: ['The message could not be sent. Please try again.', "Le message n'a pas pu être envoyé. Veuillez réessayer.", 'No se pudo enviar el mensaje. Inténtelo de nuevo.', 'Не удалось отправить сообщение. Попробуйте ещё раз.'],
  sendPreview: ['This is a preview, so the form is switched off. Nothing is sent.', 'Ceci est un aperçu : le formulaire est désactivé et rien n’est envoyé.', 'Esta es una vista previa: el formulario está desactivado y no se envía nada.', 'Это предварительная версия: форма отключена, ничего не отправляется.'],
  track: ['Track an order', 'Suivre une commande', 'Seguir un pedido', 'Отследить заказ'],
  trackHelp: ['Your order number is in your confirmation email.', 'Votre numéro de commande figure dans l’e-mail de confirmation.', 'Su número de pedido está en el correo de confirmación.', 'Номер заказа есть в письме с подтверждением.'],
  orderNumber: ['Order number', 'Numéro de commande', 'Número de pedido', 'Номер заказа'],
  trackNone: ['No order has that number. Check it against your confirmation email.', 'Aucune commande ne porte ce numéro. Vérifiez votre e-mail de confirmation.', 'Ningún pedido tiene ese número. Compruébelo en su correo de confirmación.', 'Заказа с таким номером нет. Сверьте его с письмом.'],
  noFrills: ['Contact', 'Contact', 'Contacto', 'Контакты'],
  ourEmailForm: ['our contact form', 'notre formulaire de contact', 'nuestro formulario de contacto', 'форму обратной связи'],

  // everything else
  help: ['Help', 'Aide', 'Ayuda', 'Помощь'],
  company: ['Company', 'Société', 'Empresa', 'О компании'],
  about: ['About', 'À propos', 'Quiénes somos', 'О нас'], shippingP: ['Shipping', 'Livraison', 'Envíos', 'Доставка'], returnsP: ['Returns', 'Retours', 'Devoluciones', 'Возврат'], faq: ['Questions', 'Questions', 'Preguntas', 'Вопросы'], contact: ['Contact', 'Contact', 'Contacto', 'Контакты'], privacy: ['Privacy', 'Confidentialité', 'Privacidad', 'Конфиденциальность'], terms: ['Terms', 'Conditions', 'Términos', 'Условия'],
  language: ['Language', 'Langue', 'Idioma', 'Язык'],
  currency: ['Currency', 'Devise', 'Moneda', 'Валюта'],
  lightsOut: ['Lights out', 'Éteindre', 'Apagar la luz', 'Выключить свет'],
  lightsOn: ['Lights on', 'Allumer', 'Encender la luz', 'Включить свет'],
  runBy: ['Marine Color is a trading name of Marine Color Aquarium Ltd.', 'Marine Color est un nom commercial de Marine Color Aquarium Ltd.', 'Marine Color es un nombre comercial de Marine Color Aquarium Ltd.', 'Marine Color — торговое название компании Marine Color Aquarium Ltd.'],
  lost: ['This page is not in the manual.', "Cette page n'est pas dans le manuel.", 'Esta página no está en el manual.', 'Такой страницы нет.'],
  lostText: ['It may have moved. Search by part or model number, or start from the shop.', 'Elle a peut-être changé d’adresse. Cherchez par pièce ou par modèle, ou partez de la boutique.', 'Puede que se haya movido. Busque por pieza o modelo, o empiece por la tienda.', 'Возможно, она переехала. Поищите по детали или номеру модели или начните с магазина.'],
  oops: ['Something went wrong.', 'Une erreur est survenue.', 'Algo ha fallado.', 'Что-то пошло не так.'],
  siteDesc: ['Spare parts for aquarium filters, pumps, protein skimmers, UV sterilizers and lights, matched by model number. Free tracked shipping worldwide.', "Pièces détachées pour filtres, pompes, écumeurs, stérilisateurs UV et éclairages d'aquarium, par numéro de modèle. Livraison suivie gratuite dans le monde entier.", 'Repuestos para filtros, bombas, skimmers, esterilizadores UV e iluminación de acuario, por número de modelo. Envío gratis con seguimiento a todo el mundo.', 'Запчасти для аквариумных фильтров, помп, скиммеров, УФ-стерилизаторов и светильников, по номеру модели. Бесплатная доставка с отслеживанием по всему миру.'],
} satisfies Record<string, [string, string, string, string]>;

export type Word = keyof typeof W;
export type T = (k: Word, fill?: Record<string, string | number>) => string;
export const words = (lang: Lang): T => { const i = LANGS.indexOf(lang); return (k, fill) => { let s: string = W[k][i]; for (const f in fill) s = s.replace(`{${f}}`, String(fill[f])); return s; }; };
/** Only the words a client component needs, so the whole dictionary is not sent to the browser. */
export const pick = <K extends Word>(lang: Lang, ...keys: K[]) => { const t = words(lang); return Object.fromEntries(keys.map(k => [k, t(k)])) as Record<K, string>; };
export const fill = (s: string, v: Record<string, string | number>) => { for (const k in v) s = s.replace(`{${k}}`, String(v[k])); return s; };

const ITEMS: Record<Lang, Record<string, string>> = { en: { one: 'item', other: 'items' }, fr: { one: 'article', other: 'articles', many: 'articles' }, es: { one: 'artículo', other: 'artículos', many: 'artículos' }, ru: { one: 'товар', few: 'товара', many: 'товаров', other: 'товара' } };
export const items = (lang: Lang, n: number) => `${n.toLocaleString(lang)} ${ITEMS[lang][new Intl.PluralRules(lang).select(n)] ?? ITEMS[lang].other}`;

export const CATS: Record<string, [string, string, string, string]> = {
  'spare-parts': ['Spare parts', 'Pièces détachées', 'Repuestos', 'Запчасти'], 'uv-sterilizers': ['UV sterilizers and lamps', 'Stérilisateurs et lampes UV', 'Esterilizadores y lámparas UV', 'УФ-стерилизаторы и лампы'], lighting: ['Lighting', 'Éclairage', 'Iluminación', 'Освещение'],
  'pumps-wavemakers': ['Pumps and wavemakers', 'Pompes et brasseurs', 'Bombas y generadores de olas', 'Помпы и волнообразователи'], filtration: ['Filtration', 'Filtration', 'Filtración', 'Фильтрация'], 'dosing-pumps': ['Dosing pumps', 'Pompes doseuses', 'Bombas dosificadoras', 'Дозирующие помпы'],
  'water-controllers': ['Water controllers', "Contrôleurs d'eau", 'Controladores de agua', 'Контроллеры воды'], 'protein-skimmers': ['Protein skimmers', 'Écumeurs', 'Skimmers de proteínas', 'Скиммеры'], feeders: ['Feeders', 'Distributeurs de nourriture', 'Alimentadores', 'Кормушки'], reactors: ['Reactors', 'Réacteurs', 'Reactores', 'Реакторы'],
  plumbing: ['Plumbing', 'Plomberie', 'Fontanería', 'Трубы и фитинги'], heating: ['Heating', 'Chauffage', 'Calefacción', 'Обогрев'], 'water-care': ['Water care', "Traitement de l'eau", 'Cuidado del agua', 'Уход за водой'], accessories: ['Accessories', 'Accessoires', 'Accesorios', 'Аксессуары'],
};
export const catName = (lang: Lang, c: string) => CATS[c]?.[LANGS.indexOf(lang)] ?? c;

export const CURRENCIES = ['USD', 'CAD', 'GBP', 'EUR', 'JPY', 'AUD'] as const;
export type Currency = (typeof CURRENCIES)[number];
