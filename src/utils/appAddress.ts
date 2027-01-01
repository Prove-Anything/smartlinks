/**
 * An app's address as it is now. An outside developer's app (`<handle>--<app>`) moved from
 * smartlinks.app/apps/<id>/… to an address of its own, <id>.smartlinks.host/…, so the browser keeps it apart from
 * the page that shows it. The API gives the new one; this is for an address a host saved or wrote down before.
 * Any other address is returned as it is.
 */
export function currentAppUrl(url: string): string {
  const m = /^https:\/\/smartlinks\.app\/apps\/([a-z0-9]+(?:-[a-z0-9]+)*--[a-z0-9]+(?:-[a-z0-9]+)*)(?=[/?#]|$)(.*)$/.exec(url)
  return m ? `https://${m[1]}.smartlinks.host${m[2]}` : url
}
