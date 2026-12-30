
<!-- TOC START -->

- [1. IRIS-PROTOCOL-V2](#iris-protocol-v2)
  - [1.1. Projektin tausta ja lähestymistapa](#projektin-tausta-ja-lähestymistapa)
  - [1.2. Esimerkki: Kausaalinen tapahtumakonflikti netsplit-tilanteessa](#esimerkki-kausaalinen-tapahtumakonflikti-netsplit-tilanteessa)
  - [1.3. Tutkimus kysymykset](#tutkimus-kysymykset)
- [2. Arkkitehtuuri](#arkkitehtuuri)
  - [2.1. Protokollan keskeiset mekanismit](#protokollan-keskeiset-mekanismit)
- [3. IRIS protocol-v2 – testauksen tilanne](#iris-protocol-v2-testauksen-tilanne)
  - [3.1. – alustava kolmen palvelimen tulos](#alustava-kolmen-palvelimen-tulos)
- [4. Nykyisen toteutuksen rajaukset](#nykyisen-toteutuksen-rajaukset)

<!-- TOC END -->

# 1. IRIS-PROTOCOL-V2

*IRC infrastructure with a custom server-to-server protocol and causal netsplit recovery*

IRIS-proto v2 tutkii omaan lähestymistapaan perustuvaa tapaa palauttaa IRC-verkon tila netsplitin jälkeen, IRC:n perinteisen palvelinverkkosynkronoinnin sijaan. 
Toteutus perustuu palvelinkohtaiseen tapahtumahistoriaan, sekvenssinumeroihin ja kausaaliseen kontekstiin. Näiden avulla palvelimet voivat tunnistaa puuttuvia tapahtumia, vaihtaa tapahtumahistoriaa ja muodostaa uudelleen yhtenäisen verkkotilan  myös silloin, kun palvelimet ovat tehneet toisistaan riippumattomia muutoksia verkkopartition aikana.

IRIS-Protocol-v2 on tutkimus- ja prototyyppihanke. Se on osoittanut alustavasti toimivuutta rajatuissa kahden ja kolmen palvelimen testitilanteissa yhden IRC-infrastruktuurin keskeisistä luotettavuusongelmista 
omalla toteutuksellaan.

## 1.1. Projektin tausta ja lähestymistapa

Kausaaliseen tapahtumankäsittelyyn perustuvat hajautetut järjestelmät eivät ole uusi tutkimusalue. IRIS-Protocol-v2:n omaperäinen näkökulma on näiden periaatteiden soveltaminen IRC-palvelinverkkoon, jossa perinteinen palvelinten välinen tilan synkronointi ei itsessään säilytä kaikkien rinnakkaisten tapahtumien kausaalista merkitystä.

Arkkitehtuurin suunnittelussa on hyödynnetty inspiraationa Matrixin kaltaisten hajautettujen viestintäjärjestelmien tapahtumapohjaista mallia. Tarkoituksena ei kuitenkaan ole kopioida Matrixin kokonaisarkkitehtuuria, vaan toteuttaa vastaavaan ajatteluun pohjautuva, IRC-infrastruktuuriin soveltuva ratkaisu.

IRIS käyttää tähän omaa binääristä server-to-server-protokollaa ja rajattua tapahtumapohjaista mallia. Tavoitteena on säilyttää kausaalinen eheys ja mahdollistaa netsplit-palautuminen ilman Matrixin laajemman arkkitehtuurin tuomaa monimutkaisuutta.

## 1.2. Esimerkki: Kausaalinen tapahtumakonflikti netsplit-tilanteessa
- A:ssa käyttäjä liittyy kanavalle.
- B:ssä käyttäjä poistetaan kanavalta samaan aikaan.
- B ei ole nähnyt A:n JOIN-tapahtumaa.
- Palvelimet yhdistyvät uudelleen.

Jos IRIS protokolla vol 2 pystyy säilyttämään molemmat tapahtumat ja ratkaisemaan jäsenyyden oikein, meillä on ensimmäinen askel kohti oikeasti hajautettua kanavatilaa.

## 1.3. Tutkimus kysymykset

* Pystyykö palauttamaan hajautetun IRC-verkon yhtenäiseen ja deterministiseen tilaan verkkokatkon eli netsplitin jälkeen?
* Voiko netsplitistä tehdä tilanteen, jossa verkko ei koskaan oikeasti menetä yhteistä historiaansa?
* Palvelimet voivat olla erillään, hyväksyä muutoksia itsenäisesti ja yhdistää historiansa myöhemmin?
* Miten varmistamme, ettei vanhaa tapahtumaa tarvitse enää mikään verkon palvelin ennen sen poistamista?

# 2. Arkkitehtuuri

## Protokolla

IRIS-Protocol-v2-toteutus käyttää TCP-yhteyden päällä binääristä viestikehystystä ja JSON-muotoista viestisisältöä

| Ominaisuus | Kuvaus |
|---|---|
| Siirtoprotokolla | TCP |
| Viestikehystys | Binäärinen |
| Pituusotsake | 4 tavua |
| Pituuskenttä | 32-bittinen etumerkitön kokonaisluku |
| Tavujärjestys | Big-endian |
| Viestisisältö | UTF-8-koodattu JSON |
| Enimmäisviestikoko | 1 MiB |
| Viestin rakenne | Binäärinen pituusotsake + JSON-sisältö |

Viestin rakenne:

```text
+---------------------------+
| Binary Length Header      |
| 4 bytes (UInt32 BE)       |
+---------------------------+
| UTF-8 JSON Payload        |
| Variable length           |
+---------------------------+
```


## 2.1. Protokollan keskeiset mekanismit

| Ominaisuus | Toteutusperiaate |
|---|---|
| Tapahtumien yksilöinti | `serverId` ja `sequence` |
| Tapahtumahistoria | Palvelinkohtainen tapahtumaloki |
| Kausaalinen konteksti | `causalContext` ja palvelinkohtainen vektoriseuranta |
| Puuttuvien tapahtumien tunnistus | Sekvenssinumeroiden ja tapahtumahistorian vertailu |
| Tapahtumien järjestys | Kausaalinen topologinen järjestäminen |
| JOIN/PART-käsittely | Kausaalisesti havaittujen JOIN-tapahtumien poistaminen |
| Konfliktien käsittely | Deterministinen tapahtumien järjestys |
| Netsplit-palautuminen | Tapahtumahistorioiden yhdistäminen ja tilan uudelleenrakentaminen |



# 3. IRIS protocol-v2 – testauksen tilanne

## 3.1. – alustava kolmen palvelimen tulos

Kolmen erillisen TCP-palvelinprosessin testissä toteutus selviytyi kolmesta peräkkäisestä netsplit-kierroksesta ja palautti palvelinten yhteisen tapahtumahistorian sekä yhtenevän lopputilan.

Lisäksi TCP-palautumistestissä tarkastellaan tilannetta, jossa palvelimelta puuttuu tapahtumahistorian keskeltä sekvenssi. Testi varmistaa puuttuvan tapahtuman palautumisen ja lopullisen historian yhtenevyyden.

Tulokset ovat prototyypin alustavaa testinäyttöä. Ne eivät vielä osoita tuotantovalmiutta tai kaikkien mahdollisten verkkohäiriöiden ja hyökkäystilanteiden hallintaa.

# 4. Nykyisen toteutuksen rajaukset

Seuraavat netsplit-palautumiseen liittyvät ominaisuudet vaativat vielä jatkokehitystä:

- Tapahtumahistorian pysyvä tallennus, jotta palvelin voi palauttaa historiansa prosessin uudelleenkäynnistyksen jälkeen.
- Tilannekuvien muodostaminen ja palauttaminen osana tapahtumahistorian synkronointia.
- Tapahtumahistorian turvallinen tiivistäminen ja vanhojen tapahtumien poistaminen.
- Tapahtumahistorian täydellisyyden varmistaminen usean peräkkäisen verkkopartition jälkeen.
- Pitkien verkkokatkosten ja useiden samanaikaisten verkkopartitioiden palautumistilanteiden testaaminen.
- Suurten tapahtumahistorioiden yhdistämisen ja tilan uudelleenrakentamisen suorituskyvyn arviointi.
- Rinnakkaisten JOIN/PART-tapahtumien ja muiden jäsenyysmuutosten konfliktitilanteiden laajempi testaus.
- Sen varmistaminen, että kaikki palvelimet saavuttavat saman deterministisen lopputilan tapahtumahistorioiden yhdistämisen jälkeen.
