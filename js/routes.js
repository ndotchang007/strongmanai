/** Runs on 404.html: sends addresses that moved to the blog or app subdomain there. */
(function () {
  var SITES = window.SITES;
  var path = location.pathname.replace(/\.html$/, '').replace(/\/+$/, '') || '/';
  var rest = location.search + location.hash;

  var APP = /^\/(home|init|catchup|tracking|log|create|you|customize|info|learn|timeline|stats|coach|generate|explore|leaderboards?|user-settings)$/;
  var item;

  if (path === '/signup') location.replace('/login?signup=1' + location.search.replace('?', '&') + location.hash);
  else if (APP.test(path)) location.replace(SITES.app + '/' + rest);
  else if (path === '/download') location.replace(SITES.app + path + rest);
  else if (path === '/blog') location.replace(SITES.blog + '/' + rest);
  else if (/^\/versions?$/.test(path)) location.replace(SITES.blog + '/#updates');
  else if (/^\/surveys?$/.test(path)) location.replace(SITES.blog + '/#surveys');
  else if ((item = path.match(/^\/(?:blog|versions)\/([^/]+)$/))) location.replace(SITES.blog + '/' + item[1] + rest);
  else if ((item = path.match(/^\/survey\/([^/]+)$/))) location.replace(SITES.blog + '/survey-' + item[1] + rest);
})();
