'use strict';
/* router.js — Logos 딥링크 최소 규칙 (v187, 작업 카드 C).
 *
 * 공개 주소는 세 가지만 둔다.
 *   /                  Logos 홈
 *   /?view=logos       Logos 홈
 *   /?view=malssumgil  말씀의 길(read)
 *   /?view=program40   성경통독 40주간(program40)
 * 모르는 view 값은 홈으로 정규화한다. 개인 ID·이메일·토큰·일기 내용은
 * URL에 넣지 않는다.
 *
 * 기존 history.state 기반 뒤로가기(js/navigation.js)와 맞물리는 방식:
 * - 화면 전환 때 pushState에 그 화면의 주소를 함께 쌓는다. 세 주소에
 *   해당하는 화면(home·read·program40)은 view 파라미터를 현재 화면으로
 *   맞추고, 그 밖의 화면은 view 파라미터를 지운다. 그래서 새로고침해도
 *   엉뚱한 화면으로 가지 않는다(그 밖의 화면에서 새로고침하면 홈으로
 *   오는 것은 기존 동작과 같다).
 * - 직접 진입·새로고침 때는 첫 history 기록을 정규화된 주소와 화면으로
 *   replaceState해, 뒤로가기가 딥링크 주소에 갇히지 않게 한다. */
const LOGOS_VIEW_ROUTES = {
  logos: 'home',
  malssumgil: 'read',
  program40: 'program40'
};
const LOGOS_ROUTE_PARAMS = {
  home: 'logos',
  read: 'malssumgil',
  program40: 'program40'
};

/* search 문자열(?view=...)을 화면 id로 해석한다.
 * 반환: { requested, viewId, known }
 * - view 파라미터가 없으면 requested=null, viewId='home', known=true
 * - 허용 목록에 있으면 그 화면, known=true
 * - 모르는 값이면 viewId='home', known=false */
function parseLogosViewParam(search) {
  let requested = null;
  try {
    requested = new URLSearchParams(search || '').get('view');
  } catch (e) {
    requested = null;
  }
  if (requested === null || requested === '') {
    return { requested: null, viewId: 'home', known: true };
  }
  const viewId = LOGOS_VIEW_ROUTES[requested];
  if (viewId) return { requested: requested, viewId: viewId, known: true };
  return { requested: requested, viewId: 'home', known: false };
}

/* 현재 주소에서 화면 id에 맞는 주소를 만든다. view 외의 파라미터는
 * 그대로 두고, 세 주소 밖 화면은 view 파라미터만 지운다. */
function logosUrlForView(viewId, currentHref) {
  try {
    const url = new URL(currentHref || location.href);
    const param = LOGOS_ROUTE_PARAMS[viewId];
    if (param && viewId !== 'home') url.searchParams.set('view', param);
    else url.searchParams.delete('view');
    return url.pathname + url.search + url.hash;
  } catch (e) {
    return '/';
  }
}

function logosHrefForView(viewId) {
  const param = LOGOS_ROUTE_PARAMS[viewId];
  if (!param || viewId === 'home') return '/';
  return '/?view=' + param;
}

/* 첫 진입 주소 해석. 모르는 view는 홈 주소로 정규화한 주소를 함께 준다. */
function logosInitialRoute(search, currentHref) {
  const parsed = parseLogosViewParam(search);
  return {
    viewId: parsed.viewId,
    known: parsed.known,
    url: parsed.known
      ? logosUrlForView(parsed.viewId, currentHref)
      : logosUrlForView('home', currentHref)
  };
}

const LogosRouter = {
  parse: parseLogosViewParam,
  href: logosHrefForView,
  urlForView: logosUrlForView,
  initialRoute: logosInitialRoute
};
try { window.LogosRouter = LogosRouter; } catch (e) {}
