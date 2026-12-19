# Chord Trainer

Estudi de piano en català amb entrenador, explorador, progressions i estadístiques. Funciona al navegador, amb àudio sintetitzat localment i emmagatzematge al dispositiu.

## Instal·lació i execució

Descomprimeix el projecte i obre un terminal al directori que conté `package.json`. Entorn de desenvolupament verificat amb Node.js 22 i npm 10.

```sh
npm install
npm run dev
```

Obre l’adreça local que imprimeix Vite. El primer exercici és Dm9. Pots escoltar-lo, intentar-lo i consultar la solució. Per configurar una sessió, prem la icona d’ajustos de **Sessió actual**.

## Piano MIDI

1. Connecta el piano per USB o mitjançant una interfície MIDI reconeguda pel sistema operatiu.
2. Obre **MIDI desconnectat**, prem **Connectar dispositiu MIDI**, concedeix el permís i tria l’entrada del piano.
3. Tanca el diàleg i toca un acord. El teclat visual respon als missatges Note On i Note Off dels canals d’entrada. La velocitat zero allibera la nota. El pedal CC64 manté les notes quan el valor és com a mínim 64.
4. Activa **Avalua també les notes de sustain** per comptar el so prolongat en la validació. Per defecte compten les tecles físicament premudes. El sintetitzador integrat reprodueix el teclat virtual i els exemples. Per escoltar l’entrada física, utilitza el so del piano.

L’accés a Web MIDI depèn del navegador, del permís de l’usuari i de la política del lloc. Utilitza una pestanya de Chrome o Edge d’escriptori amb HTTPS o localhost. Si un navegador o visor integrat no exposa Web MIDI, el teclat virtual i el simulador continuen disponibles. Una adreça HTTP de la xarxa local pot no oferir un context segur per a la tauleta. [Compatibilitat i requisits de Web MIDI a MDN](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/requestMIDIAccess)

### Practicar sense piano

- Amb el ratolí, activa **Retenir notes** o mantén Maj mentre cliques. Un segon clic allibera la nota. La pantalla tàctil admet diversos dits.
- A, S, D, F, G, H i J toquen les tecles blanques des de Do4. W, E, T, Y i U toquen les negres. K, O, L i P amplien el rang superior. Les lletres corresponen a la posició física al teclat QWERTY.
- Al selector d’entrada tria **Dispositiu MIDI simulat**. Indica el número MIDI i la velocitat i prem **Prémer nota** per a cada nota. Prova Dm9 amb 50, 53, 57, 60 i 64. Tanca el diàleg per reprendre l’avaluació. Torna’l a obrir per provar el sustain i alliberar notes. El simulador comparteix el descodificador amb les entrades físiques.

## Com s’avalua un acord

La validació compara classes tonals i accepta duplicacions i canvis de registre. El temps estable inicial és de 250 ms. La sessió espera l’alliberament de les notes abans de l’avanç automàtic. L’avanç manual amb notes premudes bloqueja la validació següent fins que s’alliberen. Mostrar la solució marca la resolució com a assistida. Un conjunt incomplet es pot continuar construint. Una nota aliena mantinguda un segon compta com una dificultat per al repàs adaptatiu.

| Mode | Criteri |
| --- | --- |
| Complet | Tots els graus de la fórmula, en qualsevol octava. |
| Inversió obligatòria | La nota més greu ha de tenir la classe tonal del baix indicat. |
| Flexible | En acords de quatre notes o més, la cinquena justa és opcional. |
| Pràctic | Permet ometre la cinquena justa i les extensions intermèdies. En G13 es poden tocar Sol, Si, Fa i Mi. |
| Sense fonamental | En acords amb sèptima major o menor, exclou la fonamental i conserva tercera, sèptima i extensió característica. Conserva també la cinquena alterada quan forma part de l’acord. |
| Nivell 5 | Practica inversions de disposicions reduïdes i alterna exercicis sense fonamental. La solució proposa la distribució entre les mans. |

A l’explorador, els dos lliscadors seleccionen fonamental i qualitat. La fórmula i la llista de notes descriuen l’acord teòric. Les mans, l’àudio i el teclat mostren la disposició escollida. La detecció lliure retorna coincidències exactes per classes tonals, incloses les interpretacions ambigües.

## Sessions i dades

El mode adaptatiu pondera errors i temps de resposta. La tonalitat fixa prioritza les combinacions seleccionades que encaixen millor en l’escala major de la tonalitat. Al mode cercle de quintes s’aplica el filtre de fonamentals a l’ordre del cercle. La rutina diària reparteix 20 minuts en cinc fases ajustables.

L’historial, els ajustos i les progressions personalitzades es desen a LocalStorage, per origen i perfil de navegador. A **Estadístiques**, exporta JSON per conservar l’historial o traslladar-lo. La importació en valida la versió i combina els exercicis per identificador. El CSV permet analitzar-los en un full de càlcul. El temps de pràctica suma els temps dels exercicis registrats. La mitjana, la mediana i el millor temps corresponen als exercicis resolts.

## Verificació

```sh
npm test
npm run build
npm run test:e2e
```

Playwright utilitza Chrome o Edge si els troba a les ubicacions estàndard de Windows. En altres entorns, instal·la el navegador de prova amb `npx playwright install chromium`. La variable opcional `PLAYWRIGHT_CHANNEL` permet escollir un canal instal·lat. La suite inicia el seu servidor local al port 5185.

Vitest comprova les fórmules a les dotze fonamentals, inversions, enharmonia, duplicació, omissions, octaves, reconeixement, MIDI, sustain, desconnexió, seqüenciació i dades. Les proves de navegador recorren la resolució amb ajuda i l’alliberament de tecles, la persistència, els dos lliscadors, les progressions i la rutina.

**Verificació pendent amb maquinari.** S’han utilitzat missatges simulats. Amb un piano físic cal comprovar la detecció del port pel sistema operatiu, el diàleg real de permisos, la desconnexió i reconnexió del cable, la latència percebuda, la resposta a velocitats diferents i els valors CC64 que envia el pedal concret.

## Desplegament estàtic

Executa `npm run build` i publica el contingut de `dist/` en un allotjament estàtic amb HTTPS. Conserva la carpeta `assets/` al costat d’`index.html`. La base relativa admet subdirectoris. Per provar localment la versió compilada executa `npx vite preview` i obre l’adreça del terminal.

## Arquitectura

- **music.ts** centralitza les 21 qualitats, graus, nomenclatura, transposició, disposicions, validació, identificació i conducció de veus.
- **instrument.ts** aïlla els ports Web MIDI, els missatges simulats, les fonts de notes, el sustain i la síntesi Web Audio. **Piano.tsx** representa el teclat SVG i gestiona els punters.
- **training.ts** coordina la selecció adaptativa, els temporitzadors, la puntuació i el bloqueig entre exercicis. **Settings.tsx** edita la configuració.
- **Explorer.tsx**, **Progressions.tsx** i **Routine.tsx** implementen l’exploració, el metrònom, l’editor de seqüències i la pràctica guiada.
- **history.ts** gestiona la persistència i els càlculs. **Stats.tsx** mostra l’evolució, el mapa de domini i les exportacions.
- **main.tsx** integra aquestes peces en una interfície React amb TypeScript estricte, CSS adaptable i icones Lucide. Vite compila els fitxers estàtics.

