# RacingDriven

Juego de carreras en 3D para el navegador: Ouninpohja (Finlandia, grava), Riudecanyes (Catalunya, asfalto), el Nürburgring Nordschleife, un tramo de raid inspirado en la Baja Aragón, otro con barro, vados y saltos en Transilvania, la subida de Goodwood, un cuarto de milla americano y un circuito de karting, con dieciséis vehículos.

**Jugar:** https://racingdriven.github.io/

Flechas o WASD para conducir, Espacio para el freno de mano, C cambia de cámara, arrastra con el ratón para ver el coche por fuera, R vuelve a la carretera, T vuelve a empezar desde la salida, E y Q suben y bajan marcha en secuencial y Esc pausa. También funciona con mando y en el móvil.

La web se actualiza sola con cada cambio en la rama `main`. No hace falta compilar nada; para probarlo en local basta con servir esta carpeta, por ejemplo con `python3 -m http.server`.

## Cuarto de milla

`drag.js` lleva la carrera (número, megafonía, árbol de luces, resguardo de tiempos y salas), `drun.js` cada coche en su calle y el piloto automático, `dtrack.js` el agarre de la pista y `dworld.js` el decorado. Siempre se corre en secuencial. `ETS`, en `drag.js`, guarda el tiempo de cada coche para buscarle rival: al añadir un coche hay que completarlo.

`gw.js` pone las balas de paja, la mansión, el muro y las gradas de Goodwood.

## Estadísticas

`menu.js` es la pantalla de inicio en dos mitades. `afinidad.js` guarda la afinidad de cada coche con cada circuito y sus datos; al añadir un coche o un circuito hay que completarlo, igual que los colores `TONE` de `menu.js`.

`tiempos.js` es la lista «Tus repeticiones»: el mejor tiempo de cada coche en cada tramo. Se guarda en el navegador del jugador.

`sala.js` lleva las salas para correr con amigos (código de 5 letras, hasta 4 jugadores, parrilla, choques, puestos y revancha) y `red.js` la conexión: los navegadores se encuentran por Supabase Realtime y luego se hablan directamente por WebRTC; si no pueden, los datos pasan por Supabase. Los choques entre coches están en `chocar`, en `physics.js`.

`stats.js` cuenta visitas y partidas, `cuenta.js` lleva las cuentas de los jugadores (la primera partida es libre) y `panel.js` es el panel privado del dueño. Los coches y circuitos nuevos se cuentan solos, con el nombre que tengan en `CARS` y `SETS`; solo hay que conservar las llamadas `mayRun`, `runStart`, `runStop` y `runEnd` de `main.js`.

En `physics.js`, un coche con `ev` es eléctrico: par inmediato en cada eje, sin marchas, retención al soltar, recuperación al frenar y batería (`soc`). Su sonido es el tipo con `elec` de `engine-worklet.js`.

## Créditos

- «WRC Toyota GR Yaris Rally1», de BOOST7; «1978 Lancia 037 Stradale», de DisneyCars; «Porsche 919 Hybrid Evo», de Amerbiy, y [«peugeot_205_pikes_peak»](https://sketchfab.com/3d-models/peugeot-205-pikes-peak-67397a7d2165432cae3660abb6ef02f6), de Dave Love SketchFab (Sketchfab, CC BY 4.0), modificados para el juego.
- «MAZ-6440RR Dakar», de Kevin Love SketchFab (Sketchfab, CC BY 4.0), modificado para el juego.
- Ford Ranger Dakar 2014, Porsche 911 Dakar Rallye Design y Toyota Land Cruiser 250, a partir de los modelos de Ddiaz Design en Sketchfab.
- Ford SuperVan 4.2 y Koenigsegg One:1, de sus respectivos autores, reducidos y adaptados para el juego.
- Los demás modelos de coches, de sus respectivos autores.
- Nordschleife: relieve, láser y ortofoto © GeoBasis-DE / LVermGeoRP (dl-de/by-2-0), con datos preparados por el proyecto [Nordschleife-Unity](https://github.com/linyinan11111-dotcom/Nordschleife-Unity), y © colaboradores de OpenStreetMap (ODbL).
- Baja: inspirada en la zona de Gea de Albarracín, no es el recorrido oficial. Relieve de Terrain Tiles (Mapzen; EU-DEM, Copernicus); caminos y usos del suelo © colaboradores de OpenStreetMap (ODbL), a través de Overture Maps.
- Goodwood: contiene información del sector público con licencia Open Government Licence v3.0 (LiDAR © Environment Agency). Relieve lejano de Terrain Tiles; trazado, edificios y usos del suelo © colaboradores de OpenStreetMap (ODbL), a través de Overture Maps. El lado y el largo exactos del muro de sílex son aproximados.
- Cuarto de milla: pista inventada, con medidas y luces como las de las pistas americanas.
- Transilvania: colinas al sureste de Sighișoara (Rumanía), zona por la que ha pasado el Balkan Offroad Rallye. El trazado es inventado y el barro, los vados y los saltos están añadidos para el juego. Mismas fuentes de datos que la Baja.
- [three.js](https://threejs.org) (MIT).

Las marcas y logotipos pertenecen a sus dueños. Proyecto de aficionado, sin relación con los fabricantes.

Si cambia algo en `a/`, `m/` o `data/`, hay que rehacer la lista de descarga: `python3 tools/mkfiles.py .`
