import { NAV_MENUS } from "../constants";

// telas de um menu: os submenus, ou — num menu sem submenus (ex: Dashboard) — o
// próprio menu, que abre a tela direto
function telasDoMenu(menu) {
  return menu.itens ?? [{ id: menu.id, label: menu.label, roles: menu.roles }];
}

// menus visíveis para o papel, já sem os submenus que ele não pode ver; menus que
// ficam sem nenhum submenu (ex: Financeiro para fisio) são removidos, e um menu sem
// submenus só aparece se o papel estiver em `roles`
export function getMenusDoPapel(papel) {
  return NAV_MENUS
    .map((menu) => (menu.itens ? { ...menu, itens: menu.itens.filter((i) => i.roles.includes(papel)) } : menu))
    .filter((menu) => (menu.itens ? menu.itens.length > 0 : menu.roles.includes(papel)));
}

// simulação de permissão no front-end: a tela existe e o papel pode vê-la.
// Também barra ids inexistentes (ex: hash digitado errado na URL).
export function podeAcessar(viewId, papel) {
  return NAV_MENUS.some((menu) => telasDoMenu(menu).some((i) => i.id === viewId && i.roles.includes(papel)));
}

// id do menu principal que contém a tela (pra mantê-lo expandido enquanto ela está aberta)
export function getMenuDaView(viewId) {
  return NAV_MENUS.find((menu) => telasDoMenu(menu).some((i) => i.id === viewId))?.id;
}
