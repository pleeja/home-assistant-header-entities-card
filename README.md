# Header Entities Card

Een custom Lovelace-card voor Home Assistant waarmee je interactieve entities in de titelbalk van een andere kaart plaatst.

## Installeren via HACS

1. Open HACS in Home Assistant.
2. Open rechtsboven het menu met de drie puntjes en kies **Aangepaste repositories**.
3. Voeg deze repository toe:

   ```text
   https://github.com/pleeja/home-assistant-header-entities-card
   ```

4. Kies als type **Dashboard** en klik op **Toevoegen**.
5. Open **Header Entities Card** in HACS en kies **Downloaden**.
6. Vernieuw de browsercache nadat de installatie of een update is voltooid.

HACS registreert normaal gesproken automatisch de JavaScript-resource. Controleer bij problemen onder **Instellingen > Dashboards > Bronnen** of deze resource bestaat:

```text
/hacsfiles/home-assistant-header-entities-card/home-assistant-header-entities-card.js
```

Het resourcetype moet **JavaScript-module** zijn.

## Basisgebruik

```yaml
type: custom:header-entities-card
title: Woonkamer
header_entities:
  - entity: light.woonkamer_stalamp
    tap_action:
      action: toggle
  - entity: sensor.woonkamer_tv_sensor_temperature
    show_state: true
    decimals: 1
card:
  type: entities
  entities:
    - light.woonkamer_stalamp
```

## Browser Mod-popup

`fire-dom-event` wordt ondersteund. Daardoor kan een entity in de titelbalk bijvoorbeeld een Browser Mod-popup openen:

```yaml
type: custom:header-entities-card
title: Media
header_entities:
  - entity: media_player.woonkamer_tv
    icon: mdi:television
    tap_action:
      action: fire-dom-event
      browser_mod:
        service: browser_mod.popup
        data:
          title: Woonkamer TV
          content:
            type: entities
            entities:
              - media_player.woonkamer_tv
card:
  type: entities
  entities:
    - media_player.woonkamer_tv
```

## Opties per header-entity

| Optie | Beschrijving |
| --- | --- |
| `entity` | Entity-ID. |
| `icon` | Overschrijft het standaardicoon. |
| `name` | Naam voor de tooltip en toegankelijkheidslabel. |
| `show_state` | Toont de state naast het icoon. |
| `attribute` | Toont een attribuut in plaats van de state. |
| `unit` | Overschrijft de meeteenheid. |
| `decimals` | Rondt een numerieke state af op het gekozen aantal decimalen. |
| `tap_action` | Actie bij aanklikken. |

Ondersteunde acties: `toggle`, `more-info`, `navigate`, `url`, `call-service`, `perform-action`, `fire-dom-event` en `none`.

## Versies en updates

Versies worden gepubliceerd als GitHub Releases, bijvoorbeeld `v0.3.1`. HACS controleert de repository en toont een beschikbare update in Home Assistant. Via **Opnieuw downloaden** kun je desgewenst ook een van de laatste versies selecteren.

Na een frontend-update kan een harde browserrefresh nodig zijn voordat de nieuwe JavaScript-code wordt gebruikt.

## Huidige versie

`v0.3.1`
