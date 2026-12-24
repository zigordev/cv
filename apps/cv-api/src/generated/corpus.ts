export const corpus = {
  "en": {
    "title": "Zigor López · CV",
    "context": "Language of this CV: English. Each content block is one self-contained part of the CV.",
    "blocks": [
      {
        "text": "Zigor López. Product engineer · Bilbao, Spain. Simplicity leaves room for appreciation.",
        "label": "Zigor López",
        "path": "/"
      },
      {
        "text": "Full-stack engineer, DEHN, Sep 2022 — Present. Build DEHNrisk, a web tool that works out a building’s lightning risk by the international standard IEC 62305 and shows the protection it needs. Rebuilt a legacy platform as small services with new front ends: 60% less code and a faster product. Own features from the first talk with the business to production: design, services, screens and cloud. Stack: TypeScript · NestJS · Vue · Java · Spring · Angular · AWS · Docker.",
        "label": "Experience · DEHN",
        "path": "/#experience-dehn"
      },
      {
        "text": "Backend engineer, Wise Security Global, Dec 2021 — Aug 2022. Worked on Definitive ID, a digital identity that people hold themselves and prove with verified credentials. Designed the data model and the API that issue and manage the credentials on the Alastria blockchain. Set up nodes of that network, and tested the service under load. Stack: Java · Ethereum · Docker · JMeter.",
        "label": "Experience · Wise Security Global",
        "path": "/#experience-wise"
      },
      {
        "text": "Full-stack engineer, NTT DATA, Apr 2021 — Nov 2021. Connected BBVA’s open banking with Trusple, Ant Group’s trade platform, so that importers could pay and finance their purchases in one place. Built both the services and the screens, on the bank’s own frameworks. Stack: Java · Spring · Polymer.",
        "label": "Experience · NTT DATA",
        "path": "/#experience-ntt-data"
      },
      {
        "text": "Backend engineer, Entelgy, Nov 2019 — Mar 2021. Developed the platform with which IBIL reaches and controls its electric-vehicle charging points. Built the microservices that talk to the chargers. Stack: Java · Spring.",
        "label": "Experience · Entelgy",
        "path": "/#experience-entelgy"
      },
      {
        "text": "Full-stack engineer, Dominion, May 2017 — Oct 2019. Developed Alert, a RegTech product for banks and insurers. Built the customer checks (KYC), the risk scores and the reports to the regulator. Worked across the whole product, from the backend to the screens. Stack: Java · Spring Boot · React.",
        "label": "Experience · Dominion",
        "path": "/#experience-dominion"
      },
      {
        "text": "The zigordev platform (Platform, Live). One server at AWS runs every product I build, with deploys, backups, monitoring and phone alerts written as code.\nStack: TypeScript · OpenTofu · AWS · Cloudflare · Grafana Cloud · Kafka · GitHub Actions\nRole: Sole engineer\nWhen: Since November 2026\nAWS, for every product: ≈ $37 a month; Back after the server was rebuilt, 9 December 2026: 7 min 25 s; Drills passed on 11 December 2026: 4 of 4.\nThe problem: I wanted to run my own products the way a good company would: changed only through code, watched, backed up, and cheap enough to keep for years. Most hosting is either a black box or a bill that grows with every service.\nWhat I did: One server at AWS, with no open inbound port. Visitors reach it through a Cloudflare tunnel. Every change to AWS, Cloudflare, GitHub and Grafana is OpenTofu code, and waits for my approval before it applies. Metrics, logs and traces in Grafana Cloud, with alerts that ring my phone. Database dumps every hour to S3, locked for 30 days, with a restore test every month.\nHow it works: A merge to main builds a product’s images, signs them and deploys them. The new version starts beside the old one, and stays only when its health check and a check from outside both pass. Otherwise the deploy rolls it back by itself. The products talk to each other over Kafka, which runs on the same server.\nThe outcome: On 11 December 2026 I ran four drills on the live system: a phone alert, a rollback, a secret rotation and a restore from backup. All four passed. When the server was last rebuilt from nothing, on 9 December 2026, the products were back after 7 minutes 25 seconds. The notifications service runs on it, and so does this CV.",
        "label": "Projects · The zigordev platform",
        "path": "/projects/platform"
      },
      {
        "text": "The toolkit (Shared base, Live). The shared packages, pipeline and product template behind every project here, so a new product starts in minutes.\nStack: TypeScript · Node.js · pnpm · Vitest · Expo · GitHub Actions · npm\nRole: Sole engineer\nWhen: Since November 2026\nPackages, public on npm: 14; Releases in its first month: 141; From its template to this CV running on my laptop: 14 min 19 s.\nThe problem: Every product needs the same base before its first feature: sign-in, logs, tests, a pipeline, a way to deploy. Built again each time, the base becomes most of the work, and every copy then ages on its own. One person cannot keep them all in step by hand.\nWhat I did: 14 packages, public on npm as @zigordev/*, each for one job: the base of an API, sign-in, events over Kafka, email, live updates, feature flags, monitoring, the design system and more. A product template with an API, a web app and a phone app that already work together, each with its tests. One pipeline in GitHub Actions that every repository calls. It runs the tests on a real PostgreSQL and a real Kafka, opens the pages in a real browser, walks through the phone app on iOS and Android, and deploys a product once everything passes. A command that checks, in every repository, the rules a machine can check, such as a removal date on each feature flag and each text in every language.\nHow it works: Each merge that adds or fixes something releases all 14 packages together on npm, with no password stored: npm trusts the pipeline itself. Then a bot opens a pull request with the new version in the platform and in the notifications service, and it merges by itself once its checks pass. So a fix reaches them without anyone copying it.\nThe outcome: The notifications service and this CV both started from its template. On 22 December 2026 this CV was running on my laptop 14 minutes 19 seconds after I began. Changes go out in small steps: 141 releases in the month after the first one, on 22 November 2026.",
        "label": "Projects · The toolkit",
        "path": "/projects/toolkit"
      },
      {
        "text": "Notifications (Shared service, Live). Sends the email and phone notifications of every product. Products ask over Kafka, and each request gets an answer.\nStack: Fastify · Kafka · PostgreSQL · pg-boss · Amazon SES · Firebase Cloud Messaging\nRole: Sole engineer\nWhen: Since November 2026\nAnswers to a probe during the rollback drill: 1,097 of 1,097; To roll back by itself after a failed check: 51 s; From merge to production, median of 20 deploys: 4 min 26 s.\nThe problem: Every product needs to send email, and some send push notifications to phones. If each one holds its own mail credentials, retries and limits, the same hard parts get built again and again, and no one place shows every message.\nWhat I did: One service that delivers the email and the push notifications of every product: email through Amazon SES, push through Firebase Cloud Messaging. Products ask over Kafka, from an outbox written in the same transaction as their own change, so a request is never lost, and a request that arrives twice is sent once. Every request gets an answer, sent or failed, so a product always knows what happened to its message. The text of every email and push is deleted after 30 days. The trail of each attempt stays.\nHow it works: The service reads each product’s requests as its own Kafka user, and stores the message and its delivery job in PostgreSQL in one transaction. A worker sends it, and tries again after a growing pause when the provider is busy. The outcome is written in the same transaction as the message’s new status. A product may send only from the addresses it is allowed.\nThe outcome: It has run in production since November 2026, and this CV’s contact form sends its email through it. In the rollback drill of 11 December 2026, a deploy that failed its outside check rolled itself back in 51 seconds, while a probe that asked the service once a second got an answer every time.",
        "label": "Projects · Notifications",
        "path": "/projects/notifications"
      },
      {
        "text": "The design system (Design system, Live). The components, colours and type that every product shares, tested in the browser in light and dark, in each product’s colours.\nStack: React · Base UI · Terrazzo · Storybook · Playwright\nRole: Sole engineer\nWhen: Since November 2026\nComponents: 69; Looks each one is tested in: 8; Browser tests on every change, each checked with axe: 2,720.\nThe problem: Several products and one person. Without one shared set of parts, every product would draw its own buttons, forms and pages, each a little different, and accessibility would be checked once and then forgotten.\nWhat I did: Colours, type and spacing as design tokens, built with Terrazzo: a colour set for each product, each in light and dark. Components on Base UI, published on npm as @zigordev/ui, which every product and the product template use. A story for every state of every component, run as a test in a real browser in every look, with axe checking accessibility. Parts for whole pages, such as the app shell, the top bar, the Ask bar and the timeline of this CV.\nHow it works: Each product names itself on the page, and the tokens give it its own colours, in light and in dark. A change to the design system runs every story in Chromium in eight looks: the template’s colours and those of three products, each light and dark. A story that breaks, or that axe finds a fault in, stops the change.\nThe outcome: Every page of this CV is built from it. New parts arrive one at a time, each in its own pull request with its stories, and every product gets them with its next update.",
        "label": "Projects · The design system",
        "path": "/projects/design-system"
      },
      {
        "text": "This CV (Product, Live). This site, made from the product template: English, Spanish and Basque, light and dark, and a PDF built with every release.\nStack: Next.js · Fastify · PostgreSQL · Kafka\nRole: Sole engineer\nWhen: Since December 2026\nFrom the template to running on my laptop: 14 min 19 s; Languages, each with its own PDF: 3; Code covered by tests: 99%.\nThe problem: My old CV was one long page about tools I no longer use. I wanted one that shows today’s work, reads well in English, Spanish and Basque, and is itself an example of how I build products.\nWhat I did: The site, made from the toolkit’s product template: a Next.js web app and a Fastify API on PostgreSQL. The whole CV on one page, with a bar that answers questions about it with Claude, an AI, and a case study for each live project. A PDF in each language, printed from the same texts on every build and checked against the rules that CV readers need. A contact form whose messages reach me as email through the notifications service, with no table that keeps them.\nHow it works: The texts live in one file per language, and translators correct them in Fink. Every change opens every page in Chromium, in three languages and both colour schemes, checks each with axe, and walks a visitor’s journey: go to a part of the CV, change the language, read a case study, download the PDF and send a message.\nThe outcome: Made from the template in 14 minutes 19 seconds on 22 December 2026, it has been built in small public pull requests since. It has been live at cv.zigordev.com since 23 December 2026.",
        "label": "Projects · This CV",
        "path": "/projects/cv"
      },
      {
        "text": "Gpool (Product, In development). A football pool for tournaments, where groups of friends will predict the matches and follow their standings.\nStack: Next.js · Fastify · PostgreSQL · Kafka",
        "label": "Projects · Gpool",
        "path": "/#projects-gpool"
      },
      {
        "text": "Trading bot (Product, In development). A bot for Binance’s spot market. It will test strategies on past prices, then run the best ones with simulated money.\nStack: Rust · Next.js · Fastify · PostgreSQL · DuckDB",
        "label": "Projects · Trading bot",
        "path": "/#projects-trading-bot"
      },
      {
        "text": "Languages: TypeScript, JavaScript, Rust, Java.",
        "label": "Skills · Languages",
        "path": "/#skills-languages"
      },
      {
        "text": "Frameworks: NestJS, Spring Boot, Node.js, Next.js, React, Vue, Angular.",
        "label": "Skills · Frameworks",
        "path": "/#skills-frameworks"
      },
      {
        "text": "Databases: SQL, NoSQL.",
        "label": "Skills · Databases",
        "path": "/#skills-databases"
      },
      {
        "text": "Platform & infra: Docker, AWS, Kafka, Terraform.",
        "label": "Skills · Platform & infra",
        "path": "/#skills-platform"
      },
      {
        "text": "B.Sc. Mathematics, UNED, 2026 — Present.",
        "label": "Education · B.Sc. Mathematics",
        "path": "/#education-mathematics"
      },
      {
        "text": "B.Sc. Computer Science, University of the Basque Country, 2013 — 2017.",
        "label": "Education · B.Sc. Computer Science",
        "path": "/#education-computer-science"
      },
      {
        "text": "Spanish: Native; Basque: Native; English: Fluent.",
        "label": "Languages",
        "path": "/#languages"
      }
    ]
  },
  "es": {
    "title": "Zigor López · CV",
    "context": "Language of this CV: Spanish. Each content block is one self-contained part of the CV.",
    "blocks": [
      {
        "text": "Zigor López. Product engineer · Bilbao, España. La simplicidad deja espacio para la apreciación.",
        "label": "Zigor López",
        "path": "/es"
      },
      {
        "text": "Ingeniero full stack, DEHN, Sep 2022 — Actualidad. Desarrollo DEHNrisk, una herramienta web que calcula el riesgo de rayo de un edificio según la norma internacional IEC 62305 y muestra la protección que necesita. Rehíce una plataforma heredada como servicios pequeños con interfaces nuevas: un 60 % menos de código y un producto más rápido. Me encargo de las funcionalidades desde la primera conversación con negocio hasta producción: diseño, servicios, pantallas y nube. Stack: TypeScript · NestJS · Vue · Java · Spring · Angular · AWS · Docker.",
        "label": "Experiencia · DEHN",
        "path": "/es#experience-dehn"
      },
      {
        "text": "Ingeniero backend, Wise Security Global, Dic 2021 — Ago 2022. Trabajé en Definitive ID, una identidad digital que cada persona controla y demuestra con credenciales verificadas. Diseñé el modelo de datos y la API que emiten y gestionan las credenciales en la blockchain de Alastria. Monté nodos de esa red y probé el servicio bajo carga. Stack: Java · Ethereum · Docker · JMeter.",
        "label": "Experiencia · Wise Security Global",
        "path": "/es#experience-wise"
      },
      {
        "text": "Ingeniero full stack, NTT DATA, Abr 2021 — Nov 2021. Conecté el open banking de BBVA con Trusple, la plataforma de comercio de Ant Group, para que los importadores pudieran pagar y financiar sus compras en un solo lugar. Desarrollé tanto los servicios como las pantallas, con los frameworks propios del banco. Stack: Java · Spring · Polymer.",
        "label": "Experiencia · NTT DATA",
        "path": "/es#experience-ntt-data"
      },
      {
        "text": "Ingeniero backend, Entelgy, Nov 2019 — Mar 2021. Desarrollé la plataforma con la que IBIL accede a sus puntos de recarga de vehículos eléctricos y los controla. Creé los microservicios que hablan con los cargadores. Stack: Java · Spring.",
        "label": "Experiencia · Entelgy",
        "path": "/es#experience-entelgy"
      },
      {
        "text": "Ingeniero full stack, Dominion, May 2017 — Oct 2019. Desarrollé Alert, un producto RegTech para bancos y aseguradoras. Creé las comprobaciones de clientes (KYC), las puntuaciones de riesgo y los informes al regulador. Trabajé en todo el producto, del backend a las pantallas. Stack: Java · Spring Boot · React.",
        "label": "Experiencia · Dominion",
        "path": "/es#experience-dominion"
      },
      {
        "text": "La plataforma zigordev (Plataforma, En producción). Un servidor en AWS ejecuta todos los productos que construyo, con despliegues, copias de seguridad, monitorización y alertas al móvil escritos como código.\nStack: TypeScript · OpenTofu · AWS · Cloudflare · Grafana Cloud · Kafka · GitHub Actions\nRol: Único ingeniero\nCuándo: Desde noviembre de 2026\nAWS, para todos los productos: ≈ 37 $ al mes; Vuelta tras reconstruir el servidor, 9 de diciembre de 2026: 7 min 25 s; Simulacros superados el 11 de diciembre de 2026: 4 de 4.\nEl problema: Quería ejecutar mis propios productos como lo haría una buena empresa: cambiados solo mediante código, vigilados, con copias de seguridad y lo bastante baratos como para mantenerlos durante años. Casi todo el hosting es o una caja negra o una factura que crece con cada servicio.\nQué hice: Un servidor en AWS sin ningún puerto de entrada abierto. Las visitas llegan por un túnel de Cloudflare. Cada cambio en AWS, Cloudflare, GitHub y Grafana es código de OpenTofu, y espera mi aprobación antes de aplicarse. Métricas, logs y trazas en Grafana Cloud, con alertas que suenan en mi móvil. Copias de la base de datos cada hora en S3, bloqueadas durante 30 días, con una prueba de restauración cada mes.\nCómo funciona: Un merge a main construye las imágenes de un producto, las firma y las despliega. La versión nueva arranca junto a la antigua y solo se queda si pasan su comprobación de salud y una comprobación desde fuera. Si no, el despliegue la revierte por sí solo. Los productos se hablan por Kafka, que corre en el mismo servidor.\nEl resultado: El 11 de diciembre de 2026 hice cuatro simulacros en el sistema real: una alerta al móvil, una vuelta atrás, una rotación de secretos y una restauración desde copia. Los cuatro salieron bien. La última vez que el servidor se reconstruyó desde cero, el 9 de diciembre de 2026, los productos volvieron en 7 minutos y 25 segundos. Sobre ella funcionan el servicio de notificaciones y también este CV.",
        "label": "Proyectos · La plataforma zigordev",
        "path": "/es/projects/platform"
      },
      {
        "text": "El toolkit (Base compartida, En producción). Los paquetes, el pipeline y la plantilla de producto que comparten todos los proyectos de aquí, para que un producto nuevo arranque en minutos.\nStack: TypeScript · Node.js · pnpm · Vitest · Expo · GitHub Actions · npm\nRol: Único ingeniero\nCuándo: Desde noviembre de 2026\nPaquetes, públicos en npm: 14; Versiones en su primer mes: 141; De su plantilla a este CV funcionando en mi portátil: 14 min 19 s.\nEl problema: Todo producto necesita la misma base antes de su primera funcionalidad: inicio de sesión, logs, pruebas, un pipeline, una forma de desplegar. Si se construye de nuevo cada vez, la base acaba siendo la mayor parte del trabajo, y después cada copia envejece por su cuenta. Una sola persona no puede mantenerlas todas al día a mano.\nQué hice: 14 paquetes, públicos en npm como @zigordev/*, cada uno para una tarea: la base de una API, el inicio de sesión, los eventos por Kafka, los emails, las actualizaciones en directo, los feature flags, la monitorización, el design system y más. Una plantilla de producto con una API, una web y una app móvil que ya funcionan juntas, cada una con sus pruebas. Un único pipeline en GitHub Actions al que llaman todos los repositorios. Ejecuta las pruebas sobre un PostgreSQL y un Kafka reales, abre las páginas en un navegador real, recorre la app móvil en iOS y en Android, y despliega un producto cuando todo pasa. Un comando que revisa, en cada repositorio, las reglas que una máquina puede comprobar, como una fecha de retirada en cada feature flag y cada texto en todos los idiomas.\nCómo funciona: Cada merge que añade o corrige algo publica a la vez los 14 paquetes en npm, sin ninguna contraseña guardada: npm confía en el propio pipeline. Después, un bot abre una pull request con la versión nueva en la plataforma y en el servicio de notificaciones, y se fusiona sola cuando pasa sus comprobaciones. Así, un arreglo les llega sin que nadie lo copie.\nEl resultado: El servicio de notificaciones y este CV partieron de su plantilla. El 22 de diciembre de 2026, este CV ya funcionaba en mi portátil 14 minutos y 19 segundos después de empezar. Los cambios salen en pasos pequeños: 141 versiones en el mes que siguió a la primera, del 22 de noviembre de 2026.",
        "label": "Proyectos · El toolkit",
        "path": "/es/projects/toolkit"
      },
      {
        "text": "Notificaciones (Servicio compartido, En producción). Envía los emails y las notificaciones al móvil de todos los productos. Los productos lo piden por Kafka y cada petición recibe respuesta.\nStack: Fastify · Kafka · PostgreSQL · pg-boss · Amazon SES · Firebase Cloud Messaging\nRol: Único ingeniero\nCuándo: Desde noviembre de 2026\nRespuestas a una sonda durante el simulacro de vuelta atrás: 1.097 de 1.097; Para volver atrás por sí solo tras fallar una comprobación: 51 s; Del merge a producción, mediana de 20 despliegues: 4 min 26 s.\nEl problema: Todos los productos necesitan enviar emails, y algunos envían notificaciones push a móviles. Si cada uno guarda sus credenciales de correo, sus reintentos y sus límites, las mismas partes difíciles se construyen una y otra vez, y ningún sitio muestra todos los mensajes.\nQué hice: Un servicio que entrega los emails y las notificaciones push de todos los productos: el email por Amazon SES y el push por Firebase Cloud Messaging. Los productos piden por Kafka, desde un outbox escrito en la misma transacción que su propio cambio, así que ninguna petición se pierde, y una petición que llega dos veces se envía una sola vez. Cada petición recibe una respuesta, enviado o fallido, así que un producto siempre sabe qué pasó con su mensaje. El texto de cada email y de cada push se borra a los 30 días. El registro de cada intento se queda.\nCómo funciona: El servicio lee las peticiones de cada producto con su propio usuario de Kafka, y guarda el mensaje y su tarea de entrega en PostgreSQL en una sola transacción. Un worker lo envía, y lo reintenta tras una pausa cada vez mayor cuando el proveedor está ocupado. El resultado se escribe en la misma transacción que el nuevo estado del mensaje. Un producto solo puede enviar desde las direcciones que tiene permitidas.\nEl resultado: Funciona en producción desde noviembre de 2026, y el formulario de contacto de este CV envía su correo a través de él. En el simulacro de vuelta atrás del 11 de diciembre de 2026, un despliegue que falló su comprobación desde fuera se revirtió solo en 51 segundos, mientras una sonda que preguntaba al servicio una vez por segundo recibía respuesta cada vez.",
        "label": "Proyectos · Notificaciones",
        "path": "/es/projects/notifications"
      },
      {
        "text": "El design system (Design system, En producción). Los componentes, colores y tipografía que comparten todos los productos, probados en el navegador en claro y oscuro, con los colores de cada producto.\nStack: React · Base UI · Terrazzo · Storybook · Playwright\nRol: Único ingeniero\nCuándo: Desde noviembre de 2026\nComponentes: 69; Aspectos en los que se prueba cada uno: 8; Pruebas en el navegador en cada cambio, cada una revisada con axe: 2.720.\nEl problema: Varios productos y una sola persona. Sin un conjunto de piezas compartido, cada producto dibujaría sus propios botones, formularios y páginas, cada uno un poco distinto, y la accesibilidad se revisaría una vez y luego se olvidaría.\nQué hice: Colores, tipografía y espaciado como design tokens, generados con Terrazzo: un juego de colores para cada producto, cada uno en claro y en oscuro. Componentes sobre Base UI, publicados en npm como @zigordev/ui, que usan todos los productos y la plantilla de producto. Una story para cada estado de cada componente, ejecutada como prueba en un navegador real en cada aspecto, con axe revisando la accesibilidad. Piezas para páginas enteras, como el marco de la app, la barra superior, la barra para preguntar y la línea de tiempo de este CV.\nCómo funciona: Cada producto se nombra en la página, y los tokens le dan sus propios colores, en claro y en oscuro. Un cambio en el design system ejecuta todas las stories en Chromium en ocho aspectos: los colores de la plantilla y los de tres productos, cada uno en claro y en oscuro. Una story que se rompe, o en la que axe encuentra un fallo, para el cambio.\nEl resultado: Todas las páginas de este CV están hechas con él. Las piezas nuevas llegan de una en una, cada una en su propia pull request con sus stories, y cada producto las recibe con su siguiente actualización.",
        "label": "Proyectos · El design system",
        "path": "/es/projects/design-system"
      },
      {
        "text": "Este CV (Producto, En producción). Este sitio, hecho con la plantilla de producto: en inglés, en español y en euskera, en claro y oscuro, y con un PDF generado en cada versión.\nStack: Next.js · Fastify · PostgreSQL · Kafka\nRol: Único ingeniero\nCuándo: Desde diciembre de 2026\nDe la plantilla a funcionar en mi portátil: 14 min 19 s; Idiomas, cada uno con su PDF: 3; Código cubierto por pruebas: 99 %.\nEl problema: Mi antiguo CV era una página larga sobre herramientas que ya no uso. Quería uno que mostrara el trabajo de hoy, se leyera bien en inglés, en español y en euskera, y fuera en sí mismo un ejemplo de cómo construyo productos.\nQué hice: El sitio, hecho a partir de la plantilla de producto del toolkit: una web en Next.js y una API en Fastify sobre PostgreSQL. Todo el CV en una página, con una barra que responde preguntas sobre él con Claude, una IA, y un caso de estudio para cada proyecto en producción. Un PDF en cada idioma, impreso con los mismos textos en cada build y revisado con las reglas que necesitan los lectores de CV. Un formulario de contacto cuyos mensajes me llegan como email a través del servicio de notificaciones, sin ninguna tabla que los guarde.\nCómo funciona: Los textos viven en un archivo por idioma, y los traductores los corrigen en Fink. Cada cambio abre todas las páginas en Chromium, en tres idiomas y en los dos esquemas de color, las revisa con axe y recorre el camino de una visita: ir a una parte del CV, cambiar de idioma, leer un caso de estudio, descargar el PDF y enviar un mensaje.\nEl resultado: Hecho a partir de la plantilla en 14 minutos y 19 segundos el 22 de diciembre de 2026, se ha ido construyendo desde entonces en pull requests pequeñas y públicas. Está en producción en cv.zigordev.com desde el 23 de diciembre de 2026.",
        "label": "Proyectos · Este CV",
        "path": "/es/projects/cv"
      },
      {
        "text": "Gpool (Producto, En desarrollo). Una porra de fútbol para torneos, en la que grupos de amigos pronosticarán los partidos y seguirán su clasificación.\nStack: Next.js · Fastify · PostgreSQL · Kafka",
        "label": "Proyectos · Gpool",
        "path": "/es#projects-gpool"
      },
      {
        "text": "Trading bot (Producto, En desarrollo). Un bot para el mercado spot de Binance. Probará estrategias con precios pasados y después ejecutará las mejores con dinero simulado.\nStack: Rust · Next.js · Fastify · PostgreSQL · DuckDB",
        "label": "Proyectos · Trading bot",
        "path": "/es#projects-trading-bot"
      },
      {
        "text": "Lenguajes: TypeScript, JavaScript, Rust, Java.",
        "label": "Habilidades · Lenguajes",
        "path": "/es#skills-languages"
      },
      {
        "text": "Frameworks: NestJS, Spring Boot, Node.js, Next.js, React, Vue, Angular.",
        "label": "Habilidades · Frameworks",
        "path": "/es#skills-frameworks"
      },
      {
        "text": "Bases de datos: SQL, NoSQL.",
        "label": "Habilidades · Bases de datos",
        "path": "/es#skills-databases"
      },
      {
        "text": "Plataforma e infra: Docker, AWS, Kafka, Terraform.",
        "label": "Habilidades · Plataforma e infra",
        "path": "/es#skills-platform"
      },
      {
        "text": "Grado en Matemáticas, UNED, 2026 — Actualidad.",
        "label": "Formación · Grado en Matemáticas",
        "path": "/es#education-mathematics"
      },
      {
        "text": "Grado en Ingeniería Informática, Universidad del País Vasco, 2013 — 2017.",
        "label": "Formación · Grado en Ingeniería Informática",
        "path": "/es#education-computer-science"
      },
      {
        "text": "Español: Nativo; Euskera: Nativo; Inglés: Fluido.",
        "label": "Idiomas",
        "path": "/es#languages"
      }
    ]
  },
  "eu": {
    "title": "Zigor López · CV",
    "context": "Language of this CV: Basque. Each content block is one self-contained part of the CV.",
    "blocks": [
      {
        "text": "Zigor López. Product engineer · Bilbo, Espainia. Sinpletasunak balioespenari lekua uzten dio.",
        "label": "Zigor López",
        "path": "/eu"
      },
      {
        "text": "Full-stack ingeniaria, DEHN, 2022ko iraila — gaur egun. DEHNrisk garatzen dut, eraikin baten tximista-arriskua IEC 62305 nazioarteko arauaren arabera kalkulatzen duen eta behar duen babesa erakusten duen web-tresna. Ondare-plataforma bat zerbitzu txiki eta interfaze berri gisa berregin nuen: % 60 kode gutxiago eta produktu azkarragoa. Funtzionalitateen ardura dut negozioarekiko lehen elkarrizketatik produkziora arte: diseinua, zerbitzuak, pantailak eta hodeia. Stack: TypeScript · NestJS · Vue · Java · Spring · Angular · AWS · Docker.",
        "label": "Esperientzia · DEHN",
        "path": "/eu#experience-dehn"
      },
      {
        "text": "Backend ingeniaria, Wise Security Global, 2021eko abendua — 2022ko abuztua. Definitive ID-n lan egin nuen, pertsona bakoitzak berak gordetzen duen eta egiaztatutako kredentzialekin frogatzen duen identitate digitalean. Kredentzialak Alastriaren blockchainean igorri eta kudeatzen dituzten datu-eredua eta APIa diseinatu nituen. Sare horretako nodoak martxan jarri nituen, eta zerbitzua kargapean probatu nuen. Stack: Java · Ethereum · Docker · JMeter.",
        "label": "Esperientzia · Wise Security Global",
        "path": "/eu#experience-wise"
      },
      {
        "text": "Full-stack ingeniaria, NTT DATA, 2021eko apirila — 2021eko azaroa. BBVAren open bankinga Trusplerekin, Ant Groupen merkataritza-plataformarekin, konektatu nuen, inportatzaileek erosketak leku bakarrean ordaindu eta finantzatu ahal izan zitzaten. Zerbitzuak zein pantailak garatu nituen, bankuaren beraren frameworkekin. Stack: Java · Spring · Polymer.",
        "label": "Esperientzia · NTT DATA",
        "path": "/eu#experience-ntt-data"
      },
      {
        "text": "Backend ingeniaria, Entelgy, 2019ko azaroa — 2021eko martxoa. IBILek ibilgailu elektrikoen karga-puntuetara iristeko eta haiek kontrolatzeko erabiltzen duen plataforma garatu nuen. Kargagailuekin hitz egiten duten mikrozerbitzuak eraiki nituen. Stack: Java · Spring.",
        "label": "Esperientzia · Entelgy",
        "path": "/eu#experience-entelgy"
      },
      {
        "text": "Full-stack ingeniaria, Dominion, 2017ko maiatza — 2019ko urria. Alert garatu nuen, banku eta aseguru-etxeentzako RegTech produktu bat. Bezeroen egiaztapenak (KYC), arrisku-puntuazioak eta erregulatzailearentzako txostenak eraiki nituen. Produktu osoan lan egin nuen, backendetik pantailetaraino. Stack: Java · Spring Boot · React.",
        "label": "Esperientzia · Dominion",
        "path": "/eu#experience-dominion"
      },
      {
        "text": "zigordev plataforma (Plataforma, Produkzioan). AWSko zerbitzari batek nik eraikitzen ditudan produktu guztiak exekutatzen ditu, eta hedapenak, babeskopiak, monitorizazioa eta telefonorako alertak kode gisa idatzita daude.\nStack: TypeScript · OpenTofu · AWS · Cloudflare · Grafana Cloud · Kafka · GitHub Actions\nRola: Ingeniari bakarra\nNoiz: 2026ko azarotik\nAWS, produktu guztietarako: ≈ 37 $ hilean; Zerbitzaria berreraiki ondoren berriro martxan, 2026ko abenduaren 9an: 7 min 25 s; 2026ko abenduaren 11n gainditutako simulakroak: 4tik 4.\nArazoa: Nire produktuak enpresa on batek egingo lukeen moduan exekutatu nahi nituen: kodearen bidez soilik aldatuak, zainduak, babeskopiekin, eta urte askoan mantentzeko bezain merkeak. Hosting gehiena kutxa beltz bat da, edo zerbitzu bakoitzarekin hazten den faktura bat.\nZer egin nuen: Zerbitzari bat AWSn, sarrerako atakarik ireki gabe. Bisitariak Cloudflareren tunel baten bidez iristen dira. AWSn, Cloudflaren, GitHuben eta Grafanan egiten den aldaketa oro OpenTofu kodea da, eta nire onespenaren zain geratzen da aplikatu aurretik. Metrikak, logak eta aztarnak Grafana Cloud-en, nire telefonoan jotzen duten alertekin. Datu-basearen kopiak orduro S3ra, 30 egunez blokeatuta, eta leheneratze-proba bat hilero.\nNola dabilen: main-era egindako merge batek produktu baten irudiak eraikitzen ditu, sinatu egiten ditu eta hedatu egiten ditu. Bertsio berria zaharraren ondoan abiatzen da, eta bere osasun-egiaztapena eta kanpoko egiaztapen bat gainditzen baditu bakarrik geratzen da. Bestela, hedapenak berak itzultzen du atzera. Produktuek Kafka bidez hitz egiten dute elkarrekin, eta Kafka zerbitzari berean dabil.\nEmaitza: 2026ko abenduaren 11n lau simulakro egin nituen sistema errealean: telefonorako alerta bat, atzera egite bat, sekretu baten errotazioa eta babeskopia batetik leheneratzea. Laurak ondo atera ziren. Zerbitzaria hutsetik berreraiki zen azken aldian, 2026ko abenduaren 9an, produktuak 7 minutu eta 25 segundoan itzuli ziren. Jakinarazpen-zerbitzua haren gainean dabil, eta CV hau ere bai.",
        "label": "Proiektuak · zigordev plataforma",
        "path": "/eu/projects/platform"
      },
      {
        "text": "Toolkita (Oinarri partekatua, Produkzioan). Hemengo proiektu guztiek partekatzen dituzten paketeak, pipelinea eta produktu-txantiloia, produktu berri bat minutu gutxitan abia dadin.\nStack: TypeScript · Node.js · pnpm · Vitest · Expo · GitHub Actions · npm\nRola: Ingeniari bakarra\nNoiz: 2026ko azarotik\nPaketeak, npm-n publikoak: 14; Bertsioak lehen hilabetean: 141; Bere txantiloitik CV hau nire ordenagailu eramangarrian martxan egotera: 14 min 19 s.\nArazoa: Produktu orok oinarri bera behar du lehen funtzionalitatearen aurretik: saio-hasiera, logak, probak, pipeline bat, hedatzeko modu bat. Aldi bakoitzean berriro eraikiz gero, oinarria lanaren zatirik handiena bihurtzen da, eta gero kopia bakoitza bere kabuz zahartzen da. Pertsona bakar batek ezin ditu denak eskuz egunean eduki.\nZer egin nuen: 14 pakete, npm-n publikoak @zigordev/* gisa, bakoitza lan baterako: API baten oinarria, saio-hasiera, Kafka bidezko gertaerak, posta elektronikoa, zuzeneko eguneraketak, feature flagak, monitorizazioa, diseinu-sistema eta gehiago. Produktu-txantiloi bat, jada elkarrekin dabiltzan API batekin, web aplikazio batekin eta telefonorako aplikazio batekin, bakoitza bere probekin. Biltegi guztiek deitzen duten pipeline bakarra, GitHub Actions-en. Probak benetako PostgreSQL eta Kafka baten gainean exekutatzen ditu, orriak benetako nabigatzaile batean irekitzen ditu, telefonorako aplikazioa iOS-en eta Android-en zeharkatzen du, eta produktu bat hedatzen du dena gainditzen duenean. Makina batek egiazta ditzakeen arauak biltegi bakoitzean egiaztatzen dituen komando bat, hala nola kentze-data bat feature flag bakoitzean eta testu bakoitza hizkuntza guztietan.\nNola dabilen: Zerbait gehitzen edo konpontzen duen merge bakoitzak 14 paketeak batera argitaratzen ditu npm-n, pasahitzik gorde gabe: npm pipelineaz beraz fidatzen da. Gero, bot batek pull request bat irekitzen du bertsio berriarekin plataforman eta jakinarazpen-zerbitzuan, eta bere kabuz bateratzen da egiaztapenak gainditzen dituenean. Horrela, konponketa bat haiengana iristen da inork kopiatu gabe.\nEmaitza: Jakinarazpen-zerbitzua eta CV hau bere txantiloitik abiatu ziren. 2026ko abenduaren 22an, CV hau nire ordenagailu eramangarrian martxan zegoen hasi eta 14 minutu eta 19 segundora. Aldaketak urrats txikietan ateratzen dira: 141 bertsio lehenengoaren ondorengo hilabetean, 2026ko azaroaren 22tik aurrera.",
        "label": "Proiektuak · Toolkita",
        "path": "/eu/projects/toolkit"
      },
      {
        "text": "Jakinarazpenak (Zerbitzu partekatua, Produkzioan). Produktu guztien posta elektronikoko eta telefonoko jakinarazpenak bidaltzen ditu. Produktuek Kafka bidez eskatzen dute, eta eskaera bakoitzak erantzun bat jasotzen du.\nStack: Fastify · Kafka · PostgreSQL · pg-boss · Amazon SES · Firebase Cloud Messaging\nRola: Ingeniari bakarra\nNoiz: 2026ko azarotik\nZunda bati emandako erantzunak atzera egiteko simulakroan: 1.097tik 1.097; Egiaztapen batek huts egin ondoren bere kabuz atzera egiteko: 51 s; Merge-tik produkziora, 20 hedapenen mediana: 4 min 26 s.\nArazoa: Produktu guztiek posta elektronikoa bidali behar dute, eta batzuek push jakinarazpenak telefonoetara. Bakoitzak bere posta-kredentzialak, berrsaiakerak eta mugak gordetzen baditu, zati zail berberak behin eta berriz eraikitzen dira, eta ez dago mezu guztiak erakusten dituen leku bakar bat.\nZer egin nuen: Produktu guztien posta elektronikoa eta push jakinarazpenak entregatzen dituen zerbitzu bakarra: posta Amazon SES bidez, eta push-a Firebase Cloud Messaging bidez. Produktuek Kafka bidez eskatzen dute, beren aldaketaren transakzio berean idatzitako outbox batetik; beraz, eskaerarik ez da galtzen, eta bi aldiz iristen den eskaera bat behin bakarrik bidaltzen da. Eskaera bakoitzak erantzun bat jasotzen du, bidalia edo huts egina, eta horrela produktu batek beti daki zer gertatu zen bere mezuarekin. Posta eta push bakoitzaren testua 30 egunen buruan ezabatzen da. Saiakera bakoitzaren arrastoa geratzen da.\nNola dabilen: Zerbitzuak produktu bakoitzaren eskaerak bere Kafka-erabiltzailearekin irakurtzen ditu, eta mezua eta haren entrega-lana PostgreSQLn gordetzen ditu transakzio bakar batean. Langile batek bidaltzen du, eta hornitzailea lanpetuta dagoenean berriro saiatzen da, gero eta pausa luzeagoarekin. Emaitza mezuaren egoera berriaren transakzio berean idazten da. Produktu batek baimenduta dituen helbideetatik soilik bidal dezake.\nEmaitza: 2026ko azarotik dabil produkzioan, eta CV honen harremanetarako formularioak bere posta haren bidez bidaltzen du. 2026ko abenduaren 11ko atzera egiteko simulakroan, kanpoko egiaztapena gainditu ez zuen hedapen bat bere kabuz itzuli zen atzera 51 segundotan, eta zerbitzuari segundoro galdetzen zion zunda batek erantzuna jaso zuen aldi oro.",
        "label": "Proiektuak · Jakinarazpenak",
        "path": "/eu/projects/notifications"
      },
      {
        "text": "Diseinu-sistema (Diseinu-sistema, Produkzioan). Produktu guztiek partekatzen dituzten osagaiak, koloreak eta letrak, nabigatzailean probatuak argian eta ilunean, produktu bakoitzaren koloreekin.\nStack: React · Base UI · Terrazzo · Storybook · Playwright\nRola: Ingeniari bakarra\nNoiz: 2026ko azarotik\nOsagaiak: 69; Bakoitza probatzen den itxurak: 8; Nabigatzaileko probak aldaketa bakoitzean, bakoitza axe-rekin egiaztatua: 2.720.\nArazoa: Hainbat produktu eta pertsona bakarra. Zati partekatuen multzo bakar bat gabe, produktu bakoitzak bere botoiak, formularioak eta orriak marraztuko lituzke, bakoitza apur bat desberdina, eta irisgarritasuna behin egiaztatu eta gero ahaztu egingo litzateke.\nZer egin nuen: Koloreak, letrak eta tarteak diseinu-token gisa, Terrazzorekin eraikiak: kolore-multzo bat produktu bakoitzeko, bakoitza argian eta ilunean. Base UI-ren gaineko osagaiak, npm-n @zigordev/ui gisa argitaratuak, produktu guztiek eta produktu-txantiloiak erabiltzen dituztenak. Osagai bakoitzaren egoera bakoitzerako istorio bat, nabigatzaile erreal batean proba gisa exekutatua itxura bakoitzean, eta axe-k irisgarritasuna egiaztatzen du. Orri osoetarako zatiak, hala nola aplikazioaren markoa, goiko barra, galdetzeko barra eta CV honen denbora-lerroa.\nNola dabilen: Produktu bakoitzak bere izena ematen dio orriari, eta tokenek bere koloreak ematen dizkiote, argian eta ilunean. Diseinu-sistemako aldaketa batek istorio guztiak exekutatzen ditu Chromiumen zortzi itxuratan: txantiloiaren koloreak eta beste hiru produkturenak, bakoitza argian eta ilunean. Hausten den istorio batek, edo axe-k akats bat aurkitzen dion batek, aldaketa geldiarazten du.\nEmaitza: CV honen orri guztiak harekin eginak daude. Zati berriak banan-banan iristen dira, bakoitza bere pull requestean eta bere istorioekin, eta produktu bakoitzak hurrengo eguneratzearekin jasotzen ditu.",
        "label": "Proiektuak · Diseinu-sistema",
        "path": "/eu/projects/design-system"
      },
      {
        "text": "CV hau (Produktua, Produkzioan). Gune hau, produktu-txantiloitik egina: ingelesez, gaztelaniaz eta euskaraz, argian eta ilunean, eta bertsio bakoitzarekin eraikitako PDF bat.\nStack: Next.js · Fastify · PostgreSQL · Kafka\nRola: Ingeniari bakarra\nNoiz: 2026ko abendutik\nTxantiloitik nire ordenagailu eramangarrian martxan egotera: 14 min 19 s; Hizkuntzak, bakoitza bere PDFarekin: 3; Probek estalitako kodea: % 99.\nArazoa: Nire CV zaharra jada erabiltzen ez ditudan tresnei buruzko orri luze bat zen. Gaurko lana erakutsiko zuen bat nahi nuen, ingelesez, gaztelaniaz eta euskaraz ondo irakurtzen dena, eta berez nik produktuak nola eraikitzen ditudan erakusten duen adibide bat.\nZer egin nuen: Gunea, toolkitaren produktu-txantiloitik egina: Next.js-ko web aplikazio bat eta PostgreSQL gaineko Fastify API bat. CV osoa orri bakarrean, hari buruzko galderei Clauderekin, adimen artifizial batekin, erantzuten dien barra batekin, eta kasu-azterketa bat produkzioan dagoen proiektu bakoitzeko. PDF bat hizkuntza bakoitzean, eraikitze bakoitzean testu beretatik inprimatua, eta CV-irakurleek behar dituzten arauen arabera egiaztatua. Harremanetarako formulario bat, zeinaren mezuak posta elektroniko gisa iristen zaizkidan jakinarazpen-zerbitzuaren bidez, haiek gordetzen dituen taularik gabe.\nNola dabilen: Testuak hizkuntza bakoitzeko fitxategi batean bizi dira, eta itzultzaileek Fink-en zuzentzen dituzte. Aldaketa bakoitzak orri guztiak irekitzen ditu Chromiumen, hiru hizkuntzatan eta bi kolore-eskemetan, bakoitza axe-rekin egiaztatzen du, eta bisitari baten ibilbidea egiten du: CVaren atal batera joan, hizkuntza aldatu, kasu-azterketa bat irakurri, PDFa deskargatu eta mezu bat bidali.\nEmaitza: 2026ko abenduaren 22an txantiloitik 14 minutu eta 19 segundotan egina, harrezkero pull request txiki eta publikoetan eraiki da. 2026ko abenduaren 23tik dago produkzioan, cv.zigordev.com helbidean.",
        "label": "Proiektuak · CV hau",
        "path": "/eu/projects/cv"
      },
      {
        "text": "Gpool (Produktua, Garapenean). Txapelketetarako futbol-porra bat: lagun-taldeek partiden emaitzak iragarriko dituzte eta beren sailkapena jarraituko dute.\nStack: Next.js · Fastify · PostgreSQL · Kafka",
        "label": "Proiektuak · Gpool",
        "path": "/eu#projects-gpool"
      },
      {
        "text": "Trading bot (Produktua, Garapenean). Binanceren spot merkaturako bot bat. Estrategiak iraganeko prezioekin probatuko ditu, eta gero onenak diru simulatuarekin exekutatuko ditu.\nStack: Rust · Next.js · Fastify · PostgreSQL · DuckDB",
        "label": "Proiektuak · Trading bot",
        "path": "/eu#projects-trading-bot"
      },
      {
        "text": "Lengoaiak: TypeScript, JavaScript, Rust, Java.",
        "label": "Gaitasunak · Lengoaiak",
        "path": "/eu#skills-languages"
      },
      {
        "text": "Frameworkak: NestJS, Spring Boot, Node.js, Next.js, React, Vue, Angular.",
        "label": "Gaitasunak · Frameworkak",
        "path": "/eu#skills-frameworks"
      },
      {
        "text": "Datu-baseak: SQL, NoSQL.",
        "label": "Gaitasunak · Datu-baseak",
        "path": "/eu#skills-databases"
      },
      {
        "text": "Plataforma eta azpiegitura: Docker, AWS, Kafka, Terraform.",
        "label": "Gaitasunak · Plataforma eta azpiegitura",
        "path": "/eu#skills-platform"
      },
      {
        "text": "Matematikako gradua, UNED, 2026 — gaur egun.",
        "label": "Prestakuntza · Matematikako gradua",
        "path": "/eu#education-mathematics"
      },
      {
        "text": "Informatika Ingeniaritzako gradua, Euskal Herriko Unibertsitatea, 2013 — 2017.",
        "label": "Prestakuntza · Informatika Ingeniaritzako gradua",
        "path": "/eu#education-computer-science"
      },
      {
        "text": "Gaztelania: Ama-hizkuntza; Euskara: Ama-hizkuntza; Ingelesa: Jariotasunez.",
        "label": "Hizkuntzak",
        "path": "/eu#languages"
      }
    ]
  }
};
