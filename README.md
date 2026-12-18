# Gablec

Neslužbena Android aplikacija koja prikazuje kalorije i makronutrijente jela iz Studentskog restorana Varaždin.

<!-- Screenshotovi: slike su u mapi screenshots/ pored ovog README-a. Za novu sliku dodaj još jedan <img> redak. -->
<p align="center">
  <img src="screenshots/1-dnevnik.png" width="200" alt="Dnevnik">
  <img src="screenshots/2-jelovnik.png" width="200" alt="Jelovnik">
  <img src="screenshots/3-jela.png" width="200" alt="Jela iz menze">
  <img src="screenshots/4-jelo.png" width="200" alt="Detalji jela">
</p>

## Značajke

- Popis svih jela iz menze s kalorijama i makronutrijentima (proteini, ugljikohidrati, masti)
- Današnji i sutrašnji jelovnik s izračunatim kalorijama za svaki meni
- Oznaka pouzdanosti za svako jelo: izračunato iz normativa, nepotpun normativ ili gruba procjena
- Opcionalni kalorijski dnevnik s dnevnim ciljem, povezan s jelima i jelovnikom
- Dodavanje i brisanje vlastitih jela te ručni unos
- Radi i bez interneta (zadnji dohvaćeni jelovnik ostaje spremljen)

## Preuzimanje

Najnovija verzija: **[Releases](https://github.com/mama-ti-se-kupa-gola/gablec/releases/latest)**

1. Na mobitelu preuzmi datoteku `Gablec-x.x.x.apk`
2. Otvori je i, ako Android pita, dopusti instalaciju iz tog preglednika ili upravitelja datoteka
3. Ako Play Protect upozori na nepoznatu aplikaciju, odaberi *Više detalja → Ipak instaliraj*

Za ažuriranje samo instaliraj novu verziju preko stare. Podaci iz dnevnika ostaju.

Aplikacija je trenutno dostupna samo za Android.

## Odakle su podaci

Menza ne objavljuje nutritivne vrijednosti, pa ih aplikacija izračunava iz normativa jela (sastojci i gramaže po porciji) i prosječnih nutritivnih vrijednosti namirnica. Normativi su izvučeni iz menzinog AI asistenta „Jelica“. Jelovnik se čita s javne web stranice menze.

## Privatnost

- Nema reklama ni praćenja
- Aplikacija ne prikuplja i ne šalje nikakve podatke
- Dnevnik i vlastita jela spremaju se samo na tvom mobitelu
- Jedina veza s internetom je dohvat jelovnika s web stranice menze

## Napomena

Gablec nije službena aplikacija i nije povezana sa Studentskim centrom ni Studentskim restoranom Varaždin. Sve vrijednosti su procjene: stvarne kalorije ovise o pripremi i veličini porcije. Aplikacija nije medicinski savjet.

## Za developere

Aplikacija je napravljena u [Expo](https://expo.dev) / React Native.

    npm install
    npx expo start

Aplikaciju zatim otvoriš skeniranjem QR koda u aplikaciji Expo Go.

APK se radi s `npx eas-cli build -p android --profile apk`.

## Licenca

Kod je pod [MIT licencom](LICENSE).
