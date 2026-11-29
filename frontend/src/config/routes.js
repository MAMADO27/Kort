export const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  links: "/links",
  linkDetails: (code) => `/links/${encodeURIComponent(code)}`,
  bulk: "/bulk",
  apiKeys: "/keys",
};
