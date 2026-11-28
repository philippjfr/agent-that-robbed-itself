"""A browser-persistent participant id, kept in localStorage and mirrored to a cookie."""

from __future__ import annotations

import secrets

import param
from panel.custom import JSComponent


class BrowserSession(JSComponent):
    session_id = param.String(default_factory=lambda: secrets.token_urlsafe(12))
    restored = param.Boolean(default=False, doc="True once the browser has reported its id.")

    _esm = """
    export function render({ model }) {
      const KEY = "canary_session";
      let id = window.localStorage.getItem(KEY);
      if (id && /^[A-Za-z0-9_-]{8,64}$/.test(id)) {
        model.session_id = id;
      } else {
        id = model.session_id;
        window.localStorage.setItem(KEY, id);
      }
      document.cookie = `${KEY}=${id}; path=/; max-age=604800; SameSite=Lax`;
      model.restored = true;
    }
    """
