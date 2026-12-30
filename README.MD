# IRIS-proto-v2  –IRC infrastructure with a custom server-to-server protocol and causal netsplit recovery.

IRIS-proto v2 tutkii omaan lähestymistapaan perustuvaa tapaa palauttaa IRC-verkon tila netsplitin jälkeen, IRC:n perinteisen palvelinverkkosynkronoinnin sijaan. IRIS pyrkii palauttamaan hajautetun jäsenyystilan säilyttämällä tapahtumien kausaalisen merkityksen myös silloin, kun palvelimet ovat tehneet toisistaan riippumattomia muutoksia verkkopartition aikana.

IRIS osoittanut alustavasti toimivan lähestymistavan
yhden IRC-infrastruktuurin keskeisistä luotettavuusongelmista 
omalla toteutuksellaan.

## Protokollan keskeiset mekanismit

| Ominaisuus | Toteutusperiaate |
|---|---|
| **Tapahtumien yksilöinti** | Palvelintunniste (`serverId`) ja sekvenssinumero (`sequence`) |
| **Tapahtumahistoria** | Palvelinkohtainen tapahtumaloki |
| **Kausaalinen järjestys** | Tapahtumien `causalContext` |
| **Puuttuvien tapahtumien tunnistus** | Palvelinkohtaisten sekvenssinumeroiden vertailu |
| **JOIN/PART-konfliktien käsittely** | Kausaaliseen kontekstiin perustuva jäsenyystilan palautus |
| **Netsplit-palautuminen** | Tapahtumahistorian vaihto ja synkronointi usean palvelimen välillä |


## Arkkitehtuurin lähtökohta

Kausaaliseen tapahtumankäsittelyyn perustuvat hajautetut järjestelmät eivät ole uusi tutkimusalue. IRIS-Protocol-v2:n omaperäinen näkökulma on näiden periaatteiden soveltaminen IRC-palvelinverkkoon, jossa perinteinen palvelinten välinen tilan synkronointi ei itsessään säilytä kaikkien rinnakkaisten tapahtumien kausaalista merkitystä.

Arkkitehtuurin suunnittelussa on hyödynnetty inspiraationa Matrixin kaltaisten hajautettujen viestintäjärjestelmien tapahtumapohjaista mallia. Tarkoituksena ei kuitenkaan ole kopioida Matrixin kokonaisarkkitehtuuria, vaan toteuttaa vastaavaan ajatteluun pohjautuva, IRC-infrastruktuuriin soveltuva ratkaisu.

IRIS käyttää tähän omaa binääristä server-to-server-protokollaa ja rajattua tapahtumapohjaista mallia. Tavoitteena on säilyttää kausaalinen eheys ja mahdollistaa netsplit-palautuminen ilman Matrixin laajemman arkkitehtuurin tuomaa monimutkaisuutta.


## Tavoite

* IRIS-S2S pystyy palauttamaan hajautetun IRC-verkon yhtenäiseen ja deterministiseen tilaan verkkokatkon eli netsplitin jälkeen.

### Esimerkki
- A:ssa käyttäjä liittyy kanavalle.
- B:ssä käyttäjä poistetaan kanavalta samaan aikaan.
- B ei ole nähnyt A:n JOIN-tapahtumaa.
- Palvelimet yhdistyvät uudelleen.

Jos IRIS protokolla vol 2 pystyy säilyttämään molemmat tapahtumat ja ratkaisemaan jäsenyyden oikein, meillä on ensimmäinen askel kohti oikeasti hajautettua kanavatilaa.


## Tutkimus kysymykset

* Pystyykö palauttamaan hajautetun IRC-verkon yhtenäiseen ja deterministiseen tilaan verkkokatkon eli netsplitin jälkeen?
* Voiko netsplitistä tehdä tilanteen, jossa verkko ei koskaan oikeasti menetä yhteistä historiaansa?
* Palvelimet voivat olla erillään, hyväksyä muutoksia itsenäisesti ja yhdistää historiansa myöhemmin?
* Miten varmistamme, ettei vanhaa tapahtumaa tarvitse enää mikään verkon palvelin ennen sen poistamista?

##  **IRIS protocol-v2 – testauksen tilanne**

### 15.11.2026 
Tähän mennessä saavutettu kolme erillistä TCP-palvelinta selviytyi kolmesta peräkkäisestä netsplitistä ja saavutti yhtenevän lopputilan.

Tulos on vahvistettavissa projektin dokumentaatiosta, koodista löytyvistä testeistä ja niiden testien tuloksista. Proto-v2 ja netsplit-kestävyyttä tutkitaan edelleen laajemmalla testauksella. Alustava tulos on hyvä ja osoittaa, että lähestymistavalla on selkeää potentiaalia.

Hajautetun IRC-verkon kanavajäsenyyden kausaalinen säilyttäminen ja palauttaminen verkkokatkon jälkeen palvelinkohtaisen tapahtumahistorian avulla.


### **1. Nykyinen toteutus ja perustestit**

- Kolme erillistä TCP-palvelinprosessia
- Netsplitin simulointi ja yhteyden palauttaminen
- Tapahtumien palautuminen katkon jälkeen
- Puuttuvan sekvenssin tunnistaminen ja korjaaminen