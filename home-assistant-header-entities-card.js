class HeaderEntitiesCard extends HTMLElement {
  constructor() {
    super();

    this.attachShadow({ mode: "open" });

    this._config = null;
    this._hass = null;
    this._innerCard = null;
  }

  setConfig(config) {
    if (!config.card) {
      throw new Error("Je moet een onderliggende 'card' configureren.");
    }

    this._config = {
      title: "",
      header_entities: [],
      ...config,
    };

    this._createCard();
  }

  async _createCard() {
    const helpers = await window.loadCardHelpers();

    this._innerCard = helpers.createCardElement(this._config.card);

    if (this._hass) {
      this._innerCard.hass = this._hass;
    }

    this._render();
  }

  set hass(hass) {
    this._hass = hass;

    if (this._innerCard) {
      this._innerCard.hass = hass;
    }

    this._renderHeader();
  }

  getCardSize() {
    if (this._innerCard?.getCardSize) {
      return this._innerCard.getCardSize() + 1;
    }

    return 2;
  }

  _render() {
    if (!this._config || !this._innerCard) {
      return;
    }

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
        }

        ha-card {
          overflow: hidden;
        }

        .header {
          box-sizing: border-box;
          display: flex;
          align-items: center;
          min-height: 56px;
          padding: 10px 16px;
          gap: 12px;
          border-bottom: 1px solid var(--divider-color);
        }

        .title {
          flex: 1;
          min-width: 0;
          color: var(--primary-text-color);
          font-size: 16px;
          font-weight: 500;
          line-height: 1.3;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .entities {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 6px;
          min-width: 0;
        }

        .entity {
          box-sizing: border-box;
          display: flex;
          align-items: center;
          gap: 5px;
          min-width: 36px;
          min-height: 36px;
          padding: 6px 8px;
          border: 0;
          border-radius: 18px;
          background: transparent;
          color: var(--primary-text-color);
          cursor: pointer;
          font-family: inherit;
          font-size: 14px;
        }

        .entity:hover {
          background: var(--secondary-background-color);
        }

        .entity:focus-visible {
          outline: 2px solid var(--primary-color);
          outline-offset: 2px;
        }

        .entity.unavailable {
          color: var(--disabled-text-color);
        }

        .entity.active ha-icon {
          color: var(--state-icon-active-color, var(--amber-color));
        }

        ha-icon {
          --mdc-icon-size: 22px;
          flex: none;
        }

        .state {
          max-width: 100px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .card-container {
          display: block;
          margin-top: -1px;
        }

        .card-container > * {
          display: block;
        }
      </style>

      <ha-card>
        <div class="header">
          <div class="title"></div>
          <div class="entities"></div>
        </div>

        <div class="card-container"></div>
      </ha-card>
    `;

    const container = this.shadowRoot.querySelector(".card-container");
    container.appendChild(this._innerCard);

    this._styleInnerCard();
    this._renderHeader();
  }

  async _styleInnerCard() {
    if (!this._innerCard) {
      return;
    }

    try {
      if (this._innerCard.updateComplete) {
        await this._innerCard.updateComplete;
      }
    } catch (error) {
      console.debug(
        "Header Entities Card: wachten op inner card mislukt.",
        error
      );
    }

    requestAnimationFrame(() => {
      const innerHaCard = this._findInnerHaCard(this._innerCard);

      if (!innerHaCard) {
        console.debug(
          "Header Entities Card: geen onderliggende ha-card gevonden."
        );
        return;
      }

      innerHaCard.style.borderTopLeftRadius = "0";
      innerHaCard.style.borderTopRightRadius = "0";
      innerHaCard.style.boxShadow = "none";
      innerHaCard.style.borderTop = "0";
    });
  }

  _findInnerHaCard(element) {
    if (!element) {
      return null;
    }

    if (element.localName === "ha-card") {
      return element;
    }

    const shadowHaCard = element.shadowRoot?.querySelector("ha-card");

    if (shadowHaCard) {
      return shadowHaCard;
    }

    const regularHaCard = element.querySelector?.("ha-card");

    if (regularHaCard) {
      return regularHaCard;
    }

    return null;
  }

  _renderHeader() {
    if (!this.shadowRoot || !this._config || !this._hass) {
      return;
    }

    const titleElement = this.shadowRoot.querySelector(".title");
    const entitiesElement = this.shadowRoot.querySelector(".entities");

    if (!titleElement || !entitiesElement) {
      return;
    }

    titleElement.textContent = this._config.title || "";
    entitiesElement.replaceChildren();

    for (const entityConfig of this._config.header_entities || []) {
      const config =
        typeof entityConfig === "string"
          ? { entity: entityConfig }
          : entityConfig;

      const stateObject = this._hass.states[config.entity];
      const button = document.createElement("button");

      button.type = "button";
      button.classList.add("entity");

      if (
        !stateObject ||
        ["unavailable", "unknown"].includes(stateObject.state)
      ) {
        button.classList.add("unavailable");
      }

      if (this._isActive(stateObject)) {
        button.classList.add("active");
      }

      const icon = document.createElement("ha-icon");

      icon.setAttribute(
        "icon",
        config.icon ||
          stateObject?.attributes?.icon ||
          this._defaultIcon(config.entity)
      );

      button.appendChild(icon);

      if (config.show_state) {
        const state = document.createElement("span");

        state.classList.add("state");
        state.textContent = this._formatState(stateObject, config);

        button.appendChild(state);
      }

      const friendlyName =
        config.name ||
        stateObject?.attributes?.friendly_name ||
        config.entity;

      button.title = friendlyName;
      button.setAttribute("aria-label", friendlyName);

      button.addEventListener("click", () => {
        this._handleAction(config);
      });

      entitiesElement.appendChild(button);
    }
  }

  _handleAction(config) {
    const actionConfig = config.tap_action || { action: "more-info" };
    const action = actionConfig.action || "more-info";

    // Browser Mod en andere plug-ins luisteren bij fire-dom-event naar ll-custom.
    if (action === "fire-dom-event") {
      this.dispatchEvent(
        new CustomEvent("ll-custom", {
          detail: actionConfig,
          bubbles: true,
          composed: true,
        })
      );

      return;
    }

    if (action === "toggle") {
      this._hass.callService("homeassistant", "toggle", {
        entity_id: config.entity,
      });

      return;
    }

    if (action === "more-info") {
      this.dispatchEvent(
        new CustomEvent("hass-more-info", {
          detail: {
            entityId: config.entity,
          },
          bubbles: true,
          composed: true,
        })
      );

      return;
    }

    if (action === "navigate" && actionConfig.navigation_path) {
      history.pushState(null, "", actionConfig.navigation_path);

      window.dispatchEvent(
        new CustomEvent("location-changed", {
          detail: {
            replace: false,
          },
        })
      );

      return;
    }

    if (action === "url" && actionConfig.url_path) {
      window.open(
        actionConfig.url_path,
        "_blank",
        "noopener,noreferrer"
      );

      return;
    }

    if (action === "call-service" || action === "perform-action") {
      const serviceName =
        actionConfig.service || actionConfig.perform_action;

      if (!serviceName || !serviceName.includes(".")) {
        console.error(
          "Header Entities Card: ongeldige service/action:",
          serviceName
        );

        return;
      }

      const [domain, service] = serviceName.split(".", 2);

      const serviceData = {
        ...(actionConfig.service_data || {}),
        ...(actionConfig.data || {}),
      };

      if (actionConfig.target) {
        Object.assign(serviceData, actionConfig.target);
      } else if (!serviceData.entity_id && config.entity) {
        serviceData.entity_id = config.entity;
      }

      this._hass.callService(domain, service, serviceData);

      return;
    }

    if (action === "none") {
      return;
    }

    console.warn(
      `Header Entities Card: actie '${action}' wordt niet ondersteund.`,
      actionConfig
    );
  }

  _formatState(stateObject, config) {
    if (!stateObject) {
      return "Niet gevonden";
    }

    if (config.attribute) {
      const value = stateObject.attributes[config.attribute];

      return value ?? "—";
    }

    const unit =
      config.unit ??
      stateObject.attributes.unit_of_measurement ??
      "";

    let state = stateObject.state;

    if (
      config.decimals !== undefined &&
      !Number.isNaN(Number(state))
    ) {
      state = Number(state).toFixed(config.decimals);
    }

    return unit ? `${state} ${unit}` : state;
  }

  _isActive(stateObject) {
    if (!stateObject) {
      return false;
    }

    return ![
      "off",
      "closed",
      "locked",
      "idle",
      "standby",
      "unavailable",
      "unknown",
    ].includes(stateObject.state);
  }

  _defaultIcon(entityId) {
    const domain = entityId.split(".")[0];

    const icons = {
      light: "mdi:lightbulb",
      switch: "mdi:toggle-switch",
      sensor: "mdi:eye",
      binary_sensor: "mdi:radiobox-marked",
      climate: "mdi:thermostat",
      lock: "mdi:lock",
      cover: "mdi:window-shutter",
      media_player: "mdi:cast",
      person: "mdi:account",
      input_boolean: "mdi:toggle-switch",
      automation: "mdi:robot",
      script: "mdi:script-text",
    };

    return icons[domain] || "mdi:information-outline";
  }
}

if (!customElements.get("header-entities-card")) {
  customElements.define(
    "header-entities-card",
    HeaderEntitiesCard
  );
}

window.customCards = window.customCards || [];

window.customCards.push({
  type: "header-entities-card",
  name: "Header Entities Card",
  description:
    "Plaats interactieve Home Assistant-entities in de kop van een Lovelace-card.",
  preview: false,
});

console.info(
  "%c HEADER-ENTITIES-CARD %c versie 0.3.1 ",
  "color: white; background: #03a9f4; font-weight: bold;",
  "color: #03a9f4; background: white; font-weight: bold;"
);
