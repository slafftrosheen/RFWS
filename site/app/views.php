<?php
/* Reclame Fabriek CMS · public templates. 2027 public design. */
declare(strict_types=1);

require_once __DIR__ . '/icons.php';
const ICON_ALIAS = ['letters' => 'box-letter', 'star' => 'spark', 'box' => 'lightbox'];
function icon(string $n, string $cls = 'ic'): string {
    $n = ICON_ALIAS[$n] ?? $n;
    return '<svg class="' . $cls . '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' . (RF_ICONS[$n] ?? RF_ICONS['spark']) . '</svg>';
}
/** Lottie slot: the static icon shows first (and stays for no-JS / reduced motion), the animation replaces it when visible. */
function lottie(string $name, string $label = '', string $cls = '', string $fallback = '', array $o = []): string {
    $f = ROOT . '/assets/lottie/' . $name . '.json'; // Hosted PHP and public assets can be deployed separately.
    $version = @filemtime($f) ?: ($o['assetVersion'] ?? null);
    // On the droplet the public assets live outside the PHP archive.
    if (!$version && !is_dir(ROOT . '/assets/lottie')) $version = 'rfmobile3';
    if (!$version) return $fallback;
    if (preg_match('/^rf_(svc|step)_|^rf_(sent|proof|success|loader)$/', $name)) $cls .= ' lt-ink';
    return '<div class="lt ' . e($cls) . '" data-lottie="/assets/lottie/' . e($name) . '.json?v=' . e((string)$version) . '"' . (isset($o['loop']) ? ' data-loop="' . (int)$o['loop'] . '"' : '')
        . ($label ? ' role="img" aria-label="' . e($label) . '"' : ' aria-hidden="true"') . '>' . $fallback . '</div>';
}
function light_icon(string $k): string { return ['frontlit' => 'light-frontlit', 'corona' => 'light-corona', 'neon' => 'light-neon', 'front_corona' => 'light-front-corona', 'front_side' => 'light-side', 'unlit' => 'light-unlit', 'flat' => 'flat-letter', 'lightbox' => 'lightbox'][$k] ?? 'bolt'; }
function ext_attr(string $u): string { return preg_match('#^https?://#', $u) ? ' target="_blank" rel="noopener"' : ''; }
function link_url(string $u): string { return str_starts_with($u, '/') ? url($u) : $u; }
function is_lit(string $k): bool { return !in_array($k, ['unlit', 'flat'], true); }

/* ---------------- layout ---------------- */
function layout(string $title, string $desc, string $path, string $body, array $o = []): string {
    $s = settings(); $l = lang(); $full = $title ? $title . ' · Reclame Fabriek' : 'Reclame Fabriek · ' . ui('brand.tag');
    $og = $o['og'] ?? ($s['og_image'] ?? '');
    $og = $og ? (str_starts_with($og, 'http') ? $og : site_origin() . $og) : '';
    $alts = '';
    foreach (langs() as $x) $alts .= '<link rel="alternate" hreflang="' . $x . '" href="' . e(abs_url($path, $x)) . "\">\n";
    $alts .= '<link rel="alternate" hreflang="x-default" href="' . e(abs_url($path, default_lang())) . "\">\n";
    $i18n = json_encode(['showing' => ui('filter.showing'), 'sending' => ui('f.sending'), 'ok' => ui('f.ok'), 'subOk' => ui('f.sub_ok'), 'err' => ui('f.err'), 'errLink' => ui('f.err_link'), 'mailTo' => $s['form_to'] ?? '', 'mapsQ' => $s['maps_query'] ?? '', 'mapTitle' => ui('map_show') . ' · Reclame Fabriek', 'lang' => $l, 'searchIdx' => url('/search.json') . '?v=rf27neon' , 'sNone' => ui('search.none'), 'sG' => ['profile' => ui('search.g_profiles'), 'story' => ui('search.g_projects'), 'page' => ui('search.g_pages'), 'action' => ui('search.g_actions')],
        'themeNames' => ['light' => ui('theme.light'), 'dark' => ui('theme.dark'), 'auto' => ui('theme.auto')], 'copied' => ui('copied'),
        'cmpMax' => ui('cmp.max'), 'cmpTitle' => ui('cmp.title'), 'cmpN' => ui('cmp.n'), 'cmpRows' => ['light' => ui('cmp.light'), 'size' => ui('letter_height'), 'depth' => ui('depths'), 'custom' => ui('cmp.custom'), 'yes' => ui('cmp.yes'), 'no' => ui('cmp.no')], 'cmpOpen' => ui('cmp.open_profile'), 'cmpRemove' => ui('cmp.remove'), 'hint' => lang_hint_strings()], JSON_UNESCAPED_UNICODE);
    $robots = !empty($o['noindex']) ? '<meta name="robots" content="noindex">' : '';
    $preview = !empty($GLOBALS['PREVIEW']) ? '<div class="preview-bar">Предпросмотр: страница не опубликована</div>' : '';
    $pre = '';
    if (!empty($o['preload']) && ($m = media($o['preload']))) { $set = []; foreach ($m['sizes'] as $z) $set[] = '/uploads/' . $m['file'] . '-' . $z . '.webp ' . min($z, (int)$m['w']) . 'w'; $pre = '<link rel="preload" as="image" imagesrcset="' . e(implode(', ', $set)) . '" imagesizes="100vw" fetchpriority="high">'; }
    $mo = $s['motion'] ?? 'full';
    $css = (!is_dir(ROOT . '/assets') || is_file(ROOT . '/assets/css/site.min.css')) ? 'site.min.css' : 'site.css'; $js = (!is_dir(ROOT . '/assets') || is_file(ROOT . '/assets/js/site.min.js')) ? 'site.min.js' : 'site.js';
    $boot = '/assets/js/boot.js?v=' . @filemtime(ROOT . '/assets/js/boot.js');
    return '<!doctype html><html lang="' . $l . '" data-theme="light" data-theme-default="' . e(in_array($s['theme_default'] ?? 'auto', ['auto', 'light', 'dark'], true) ? ($s['theme_default'] ?? 'auto') : 'auto') . '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><script src="' . $boot . '"></script>'
        . '<title>' . e($full) . '</title><meta name="description" content="' . e($desc) . '">' . $robots
        . '<link rel="canonical" href="' . e(abs_url($path)) . '">' . "\n" . $alts
        . '<meta property="og:type" content="website"><meta property="og:site_name" content="Reclame Fabriek"><meta property="og:locale" content="' . e($l) . '">'
        . '<meta property="og:title" content="' . e($full) . '"><meta property="og:description" content="' . e($desc) . '"><meta property="og:url" content="' . e(abs_url($path)) . '">'
        . ($og ? '<meta property="og:image" content="' . e($og) . '">' : '') . '<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#1C1D20">'
        . '<link rel="icon" href="/assets/brand/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon.ico" sizes="32x32"><link rel="apple-touch-icon" href="/assets/brand/apple-touch-icon.png">'
        . '<link rel="preload" href="/assets/fonts/' . ($l === 'ru' ? 'sofia-sans-condensed-cyrillic-wght-normal' : 'barlow-condensed-600-latin') . '.woff2" as="font" type="font/woff2" crossorigin>'
        . $pre . ($css === 'site.css' ? '<link rel="stylesheet" href="/assets/css/fonts.css?v=rf27type1">' : '') . '<link rel="stylesheet" href="/assets/css/' . $css . '?v=' . (@filemtime(ROOT . '/assets/css/' . $css) ?: 'rf27acryl') . '">' . ($o['css'] ?? '')
        . '<script src="/assets/js/' . $js . '?v=' . (@filemtime(ROOT . '/assets/js/' . $js) ?: 'rf27logo') . '" defer></script>' . ($o['js'] ?? '') . '</head>'
        . '<body class="motion-' . e($mo) . (!empty($o['body']) ? ' ' . e($o['body']) : '') . '" data-i18n="' . e($i18n) . '">' . $preview . header_html($path, $o['cta'] ?? true) . '<main id="main">' . $body . '</main>' . footer_html() . '</body></html>';
}

/* 2.3 · language menu: native name + English name, current page kept, choice remembered (localStorage, no cookie) */
const LANG_EN = ['en' => 'English', 'lv' => 'Latvian', 'ru' => 'Russian', 'nl' => 'Dutch', 'de' => 'German', 'sv' => 'Swedish'];
function lang_hint_strings(): array {
    $o = []; foreach (langs() as $x) $o[$x] = ['t' => tr(ui_all()['lang.hint'] ?? [], $x), 'go' => tr(ui_all()['lang.hint_go'] ?? [], $x)];
    return $o;
}
// Small decorative flags. The language name and code stay available without colour.
function lang_flag(string $code): string {
    $drawing = match ($code) {
        'en' => '<path fill="#012169" d="M0 0h60v36H0z"/><path stroke="#fff" stroke-width="7" d="m0 0 60 36M0 36 60 0"/>'
            . '<path fill="#c8102e" d="M0 0l30 18h-4L0 2.4zM60 36 30 18h4L60 33.6zM0 36l30-18v-2.4L0 33.6zM60 0 30 18v2.4l30-18z"/>'
            . '<path stroke="#fff" stroke-width="12" d="M30 0v36M0 18h60"/><path stroke="#c8102e" stroke-width="7.2" d="M30 0v36M0 18h60"/>',
        'lv' => '<path fill="#9e3039" d="M0 0h60v36H0z"/><path fill="#fff" d="M0 14.4h60v7.2H0z"/>',
        'nl' => '<path fill="#ae1c28" d="M0 0h60v12H0z"/><path fill="#fff" d="M0 12h60v12H0z"/><path fill="#21468b" d="M0 24h60v12H0z"/>',
        'sv' => '<path fill="#006aa7" d="M0 0h60v36H0z"/><path stroke="#fecc02" stroke-width="7.2" d="M22.5 0v36M0 18h60"/>',
        'de' => '<path fill="#000" d="M0 0h60v12H0z"/><path fill="#d00" d="M0 12h60v12H0z"/><path fill="#ffce00" d="M0 24h60v12H0z"/>',
        'ru' => '<path fill="#fff" d="M0 0h60v12H0z"/><path fill="#0039a6" d="M0 12h60v12H0z"/><path fill="#d52b1e" d="M0 24h60v12H0z"/>',
        default => '',
    };
    return $drawing === '' ? '' : '<svg class="lang-flag" width="22" height="14" viewBox="0 0 60 36" preserveAspectRatio="none" aria-hidden="true" focusable="false">' . $drawing . '</svg>';
}
function lang_links(string $path, string $cls): string {
    $li = '';
    foreach (langs() as $x) {
        $cur = $x === lang();
        $li .= '<li><a class="' . $cls . '-a" href="' . e(url($path, $x)) . '" hreflang="' . $x . '" lang="' . $x . '" data-lang-pick="' . $x . '"' . ($cur ? ' aria-current="true"' : '') . '>'
             . lang_flag($x) . '<span class="lang-names"><span class="lang-native">' . e(LANG_NAMES[$x]) . '</span></span>' . ($cur ? icon('check', 'ic ic-s lang-tick') : '') . '</a></li>';
    }
    return $li;
}
function lang_switch(string $path): string {
    if (count(langs()) < 2) return '';
    return '<div class="hdr-pop lang" data-pop><button class="hdr-ctl" type="button" aria-expanded="false" aria-controls="lang-menu" data-pop-btn aria-label="' . e(ui('lang')) . ': ' . e(LANG_NAMES[lang()]) . '">'
        . lang_flag(lang()) . '<span class="hdr-ctl-t">' . strtoupper(lang()) . '</span>' . icon('chev', 'ic ic-xs hdr-chev') . '</button>'
        . '<div class="pop pop-lang" id="lang-menu" hidden data-pop-panel><p class="pop-h">' . e(ui('lang')) . '</p><ul class="lang-list">' . lang_links($path, 'lang') . '</ul></div></div>';
}
function theme_opts(string $cls): string {
    $o = '';
    foreach (['light' => 'sun', 'dark' => 'moon', 'auto' => 'auto'] as $k => $ic) $o .= '<button type="button" class="' . $cls . '" role="menuitemradio" aria-checked="false" data-theme-set="' . $k . '">' . icon($ic, 'ic ic-s ic-theme') . '<span>' . e(ui('theme.' . $k)) . '</span></button>';
    return $o;
}
function theme_switch(): string {
    return '<div class="hdr-pop theme" data-pop><button class="hdr-ctl hdr-ctl-ic" type="button" aria-expanded="false" aria-controls="theme-menu" data-pop-btn data-theme-btn aria-label="' . e(ui('theme.label')) . '">'
        . '<span class="th-ic th-ic-light">' . icon('sun', 'ic ic-s ic-theme') . '</span><span class="th-ic th-ic-dark">' . icon('moon', 'ic ic-s ic-theme') . '</span></button>'
        . '<div class="pop pop-theme" id="theme-menu" hidden data-pop-panel role="menu" aria-label="' . e(ui('theme.label')) . '"><p class="pop-h" aria-hidden="true">' . e(ui('theme.label')) . '</p>' . theme_opts('pop-opt') . '</div></div>';
}
function brand_link(): string {
    return '<a class="brand" href="' . e(url('/')) . '" aria-label="Reclame Fabriek, ' . e(ui('home')) . '">'
        . '<img src="/assets/brand/rf-roundel.png" width="168" height="171" alt="Reclame Fabriek" fetchpriority="high">'
        . '<img src="/assets/brand/rf-signature.svg" width="214" height="57" alt="Quality custom signs, since 1993"></a>';
}
function search_btn(): string {
    return '<button class="ftr-search" type="button" data-search-open aria-haspopup="dialog">' . icon('search', 'ic ic-s') . e(ui('search.open')) . '<kbd data-kbd>Ctrl K</kbd></button>';
}

function header_html(string $path, bool $cta): string {
    $s = settings();
    $nav = [
        [ui('home'), url('/'), '/'],
        [ui('nav.profiles'), url('/product-profiles/'), '/product-profiles/'],
        ['LED Glass Neon™', url('/led-glass-neon/'), '/led-glass-neon/'],
        ['LumiSign Control™', $s['lumisign_control_url'] ?? '', ''],
        [ui('nav.projects'), url('/projects/'), '/projects/'],
        [ui('nav.research'), url('/signage-research/'), '/signage-research/'],
        [ui('nav.contact'), url('/contact/'), '/contact/'],
    ];
    $items = '';
    $cur = $GLOBALS['NAV_CUR'] ?? $path;
    foreach ($nav as [$lbl, $href, $key]) {
        if (!$href) continue;
        if (!$key && str_starts_with($href, '/')) { $key = $href; $href = url($href); }   // 2.5: LumiSign Control lives on this site now
        $ext = !$key;
        $items .= '<li><a href="' . e($href) . '"' . ($key && $key === $cur ? ' aria-current="page"' : '') . ($ext ? ' target="_blank" rel="noopener"' : '') . '>' . e($lbl) . ($ext ? icon('ext', 'ic ic-s') : '') . '</a></li>';
    }
    $drawer = ($cta ? '<a class="btn btn-red nav-quote" href="' . e(url('/contact/')) . '#quote">' . e(ui('cta.quote')) . ' ' . icon('arrow','ic ic-s') . '</a>' : '')
            . '<div class="nav-extra"><div class="nav-x"><p class="k">' . e(ui('lang')) . '</p><ul class="nav-langs">' . lang_links($path, 'nl') . '</ul></div>'
            . '<div class="nav-x"><p class="k">' . e(ui('theme.label')) . '</p><div class="seg-theme" role="menu" aria-label="' . e(ui('theme.label')) . '">' . theme_opts('seg-opt') . '</div></div></div>';
    return '<a class="skip" href="#main">' . e(ui('skip')) . '</a><header class="hdr" data-hdr><div class="wrap hdr-in">'
        . brand_link()
        . '<nav class="nav" aria-label="' . e(ui('menu')) . '" id="nav"><ul>' . $items . '</ul>' . $drawer . '</nav>'
        . '<div class="hdr-tools">' . lang_switch($path) . theme_switch() . '</div>'
        . ($cta ? '<a class="btn btn-red hdr-cta" href="' . e(url('/contact/')) . '#quote">' . e(ui('cta.quote')) . '</a>' : '')
        . '<button class="nav-btn" type="button" aria-controls="nav" aria-expanded="false" data-nav-btn data-open-label="' . e(ui('menu')) . '" data-close-label="' . e(ui('close')) . '"><span class="sr">' . e(ui('menu')) . '</span>' . icon('menu', 'ic ic-open') . icon('close', 'ic ic-close') . '</button></div></header>'
        . '<div class="lang-hint" data-lang-hint hidden><div class="wrap lang-hint-in"><span data-lang-hint-t></span><a class="btn btn-light btn-s" data-lang-hint-go href="#"></a><button type="button" class="lang-hint-x" data-lang-hint-x aria-label="' . e(ui('close')) . '">' . icon('close', 'ic ic-s') . '</button></div></div>';
}

function footer_html(): string {
    $s = settings(); $con = ''; $soc = ''; $logos = '';
    foreach ($s['contacts'] ?? [] as $c) {
        $tel = preg_replace('/[^\d+]/', '', $c['phone'] ?? '');
        $con .= '<li><span class="k">' . e(tr($c['role'] ?? [])) . '</span><b>' . e($c['name'] ?? '') . '</b>' . ($tel ? '<a href="tel:' . e($tel) . '">' . icon('phone', 'ic ic-s') . e($c['phone']) . '</a>' : '') . (!empty($c['email']) ? '<a href="mailto:' . e($c['email']) . '">' . icon('mail', 'ic ic-s') . e($c['email']) . '</a>' : '') . '</li>';
    }
    foreach ($s['social'] ?? [] as $x) $soc .= '<li><a href="' . e($x['url']) . '" target="_blank" rel="noopener">' . e($x['name']) . '</a></li>';
    foreach ($s['partner_logos'] ?? [] as $id) $logos .= img($id, 'Partner logo', '', false, '300px');
    $partners = $logos ? '<div class="ftr-partners"><div class="wrap"><span class="k">' . e(ui('lsez')) . '</span><div class="logos">' . $logos . '</div></div></div>' : '';
    return '<footer class="ftr">' . $partners . '<div class="wrap"><div class="ftr-top"><div class="ftr-brand">' . brand_link() . '<p>' . e(ui('footer.tag')) . '</p></div>'
        . '<div class="ftr-col"><h2 class="k">' . e(ui('find_us')) . '</h2><address>' . nl2br(e(tr($s['address'] ?? [])), false) . '</address>'
        . '<a class="lnk" href="https://www.google.com/maps/search/?api=1&amp;query=' . e(rawurlencode($s['maps_query'] ?? '')) . '" target="_blank" rel="noopener">' . e(ui('open_maps')) . ' ' . icon('ext', 'ic ic-s') . '</a></div>'
        . '<div class="ftr-col ftr-con"><h2 class="k">' . e(ui('contacts')) . '</h2><ul>' . $con . '</ul></div><div class="ftr-col"><h2 class="k">' . e(ui('follow')) . '</h2><ul class="soc">' . $soc . '</ul></div></div>'
        . '<div class="ftr-base"><span>© ' . e($s['founded'] ?? '1993') . '–' . date('Y') . ' ' . e($s['company'] ?? 'Reclame Fabriek') . '. ' . e(ui('rights')) . '</span>' . search_btn() . '<span><a href="' . e(url('/privacy-policy/')) . '">' . e(ui('privacy')) . '</a></span>' . motion_btn('mo-ftr') . '</div></div></footer>'
        . '<dialog class="cmdk" data-cmdk aria-label="' . e(ui('search.open')) . '"><div class="cmdk-box"><div class="cmdk-top">' . icon('search', 'ic') . '<input type="text" role="combobox" aria-expanded="true" aria-controls="cmdk-list" aria-autocomplete="list" aria-label="' . e(ui('search.open')) . '" placeholder="' . e(ui('search.ph')) . '" autocomplete="off" spellcheck="false" data-cmdk-q><button type="button" class="cmdk-esc" data-cmdk-close aria-label="' . e(ui('close')) . '"><kbd>Esc</kbd>' . icon('close', 'ic ic-s') . '</button></div>'
        . '<div class="cmdk-list" id="cmdk-list" role="listbox" aria-label="' . e(ui('search.open')) . '" data-cmdk-list></div><p class="cmdk-foot">' . icon('keyboard', 'ic ic-xs') . e(ui('search.hint')) . '</p></div></dialog>'
        . '<div class="cmp-bar" data-cmp-bar hidden><div class="wrap cmp-bar-in"><span class="cmp-bar-t">' . icon('compare', 'ic ic-s') . '<b data-cmp-n></b></span><ul class="cmp-thumbs" data-cmp-thumbs></ul>'
        . '<button type="button" class="btn btn-light btn-s" data-cmp-open>' . e(ui('cmp.title')) . '</button><button type="button" class="cmp-x" data-cmp-clear aria-label="' . e(ui('cmp.clear')) . '">' . icon('close', 'ic ic-s') . '</button></div></div>'
        . '<dialog class="cmp-dlg" data-cmp-dlg aria-labelledby="cmp-h"><div class="cmp-box"><div class="cmp-head"><h2 class="h3" id="cmp-h">' . e(ui('cmp.title')) . '</h2><button type="button" class="lb-x cmp-close" data-cmp-close aria-label="' . e(ui('close')) . '">' . icon('close') . '</button></div><div class="cmp-scroll" data-cmp-table tabindex="0"></div></div></dialog>'
        . '<div class="toasts" role="status" aria-live="polite" data-toasts></div>'
        . '<a class="totop" href="#main" data-totop aria-label="' . e(ui('totop')) . '" hidden><svg viewBox="0 0 48 48" aria-hidden="true"><circle class="totop-track" cx="24" cy="24" r="21"/><circle class="totop-led" cx="24" cy="24" r="21" pathLength="100"/></svg>' . icon('arrow-up', 'ic ic-s') . '</a>'
        . '<dialog class="lb" data-lb aria-label="' . e(ui('viewer')) . '"><button class="lb-x" type="button" data-lb-close aria-label="' . e(ui('close')) . '">' . icon('close') . '</button><img alt="" data-lb-img><p data-lb-cap aria-live="polite"></p>'
        . '<button class="lb-nav lb-prev" type="button" data-lb-prev aria-label="' . e(ui('prev')) . '">‹</button><button class="lb-nav lb-next" type="button" data-lb-next aria-label="' . e(ui('next')) . '">›</button></dialog>';
}

/* ---------------- components ---------------- */
function crumbs(array $trail): string {
    $o = '<nav class="crumbs" aria-label="' . e(ui('crumbs')) . '"><a href="' . e(url('/')) . '">' . e(ui('home')) . '</a>';
    foreach ($trail as $i => [$label, $href]) $o .= '<span>/</span>' . ($href ? '<a href="' . e(url($href)) . '">' . e($label) . '</a>' : '<span aria-current="page">' . e($label) . '</span>');
    return $o . '</nav>';
}
function video_html(string $v, ?string $poster, string $label): string {
    $id = youtube_id($v); if (!$id) return '';
    return '<div class="vid" data-yt="' . e($id) . '">' . ($poster ? img($poster, '', 'vid-poster', false, '(min-width: 1100px) 60vw, 100vw') : '') . '<button class="vid-play" type="button" data-yt-play aria-label="' . e(ui('play') . ': ' . $label) . '">' . icon('play') . '<span>' . e(ui('play')) . '</span></button><p class="vid-note">' . e(ui('yt_note')) . '</p></div>';
}
function gallery_html(array $ids, string $alt, string $cls = 'gal'): string {
    $o = '';
    $ids = array_values(array_filter($ids, fn($id) => media($id)));
    // Share each row in proportion to the real widths at a common height.
    $ratios = array_map(fn($id) => max(1, media($id)['w']) / max(1, media($id)['h']), $ids);
    $share = static function (int $i, int $cols) use ($ratios): float {
        $row = array_slice($ratios, intdiv($i, $cols) * $cols, $cols);
        $total = array_sum($row) + ($cols - count($row)) * 1.33;
        return round($ratios[$i] / $total, 6);
    };
    foreach ($ids as $i => $id) {
        $im = media($id);
        $o .= '<li style="--four:' . $share($i, 4) . ';--two:' . $share($i, 2) . '"><a href="' . e(media_big($id)) . '" data-lb-item data-cap="' . e(tr($im['alt'] ?? []) ?: $alt) . '">' . img($id, $alt, '', false, '(min-width: 1100px) 25vw, 50vw') . '<span class="zoom">' . icon('zoom', 'ic ic-s') . '</span></a></li>';
    }
    return $o ? '<ul class="' . $cls . '" data-lb-group>' . $o . '</ul>' : '';
}
function sec_h(array $c, string $extra = '', bool $lit = false): string {
    return '<header class="sec-h">' . (tr($c['kicker'] ?? []) ? '<p class="k' . ($lit ? ' k-lit' : '') . '">' . e(tr($c['kicker'])) . '</p>' : '') . '<h2 class="h2">' . e(tr($c['title'] ?? [])) . '</h2>' . (tr($c['text'] ?? []) ? '<p class="lead-s">' . inline(tr($c['text'])) . '</p>' : '') . $extra . '</header>';
}
/** Use the company logo wherever a profile has no approved cover. */
const PROFILE_LOGO = '/assets/brand/rf-logo-original-512.png';
function profile_cover(array $p, string $alt, bool $large = false): string {
    $image = img($p['cover'] ?? null, $alt, '', $large, $large ? '(min-width:880px) 48vw, 100vw' : '(min-width:1100px) 25vw, (min-width:640px) 33vw, 50vw');
    return $image ?: '<span class="profile-placeholder"><img src="' . PROFILE_LOGO . '" alt="Reclame Fabriek" width="512" height="512" decoding="async"></span>';
}
function finish_palette(string $slug): string {
    if (!in_array($slug, ['profile-5', 'profile-7b'], true)) return '';
    $trim = $slug === 'profile-5';
    // Gemini GemTrim Flex references. RGB values simulate the finishes on screen.
    $codes = $trim ? [
        'White 5687'=>'ffffff','Pearl Grey 4272'=>'f6f5eb','Ivory 2718'=>'fcf2c2','Yellow 2000'=>'f7e400',
        'Mustard'=>'ffd819','Dove Grey 4310'=>'797c77','Black 2025'=>'0a0a0a','Midnight Blue 2767'=>'222150',
        'Dark Blue 2050'=>'21306b','Intense Blue 2945'=>'075e90','Purple 2287'=>'58175e','Teal 3210'=>'008581',
        'Spring Green 3555'=>'75b745','Holiday Green 1225'=>'00954d','Irish Green 2426'=>'008142','Light Green 2108'=>'4aa048',
        'Hunter Green 2162'=>'134431','Orange 2119'=>'ee5825','Mango 2540'=>'f68b28','Red 2793'=>'cf202c',
        'Maroon 2240'=>'792435','Burgundy 4840'=>'621c30','Brown 2418'=>'51322a','Bronze 0313'=>'695344',
        'Medium Bronze 3120'=>'6d5f51','Duranodic Bronze 3130'=>'403833','Metallic Silver 8886'=>'a5a6a4','Brushed Silver 8884'=>'bcbdb9',
        'Polished Silver 8885'=>'d6d7d4','Brushed Gold 2764'=>'b89b64','Polished Gold 2766'=>'d6b360'
    ] : [
        'RAL 9003'=>'f4f4f4','RAL 7016'=>'383e42','RAL 9005'=>'151515','PMS 300C'=>'005eb8',
        'RAL 5002'=>'20214f','RAL 3020'=>'cc0605','RAL 2008'=>'f75e25','RAL 1003'=>'f9a800','RAL 6016'=>'015d52'
    ];
    $items = '';
    foreach ($codes as $name=>$colour) $items .= '<li><i style="--colour:#' . $colour . '"></i>' . e($name) . '</li>';
    return '<details class="finish-chart"' . ($trim ? '' : ' open') . '><summary>' . e(ui('colourGuide')) . ' · ' . ($trim ? 'SignTrim' : '7b') . ' (' . count($codes) . ')</summary><ul>' . $items . '</ul><p class="small">' . e(ui('screenColours')) . ($trim ? ' <a href="https://geminimade.com/signage/supplies/gemtrim-trim-cap/" target="_blank" rel="noopener">Gemini GemTrim™ ↗</a>' : '') . '</p></details>';
}
function profile8_section(): string {
    return '<figure class="diagram profile-section"><svg viewBox="0 0 480 270" role="img" aria-label="' . e(ui('construction')) . ' · ' . e(ui('light.front_side')) . '">
    <defs><linearGradient id="acrylic"><stop stop-color="#f8a696"/><stop offset="1" stop-color="#ef4835"/></linearGradient></defs>
    <g stroke="#262829" stroke-width="2.4" stroke-linejoin="round"><path fill="#ececed" d="M66 20h18v229H66z"/><path fill="#565e63" d="M101 52h12v165h-12z"/>
    <path d="M113 52h220v12H113zM113 205h220v12H113z" fill="url(#acrylic)"/><path fill="#fffefa" d="M333 52h13v165h-13z"/>
    <path d="M113 79h10v32h-10zM113 158h10v32h-10z" fill="#aaa"/><path d="M123 85a10 10 0 0 1 0 20zM123 164a10 10 0 0 1 0 20z" fill="#ffd356"/></g>
    <g fill="#ffb02d" opacity=".19"><path d="M130 94l202-30v106zM130 174l202-75v106z"/></g>
    <g stroke="#d63828" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M195 42V14m-7 7 7-7 7 7M268 42V14m-7 7 7-7 7 7M195 227v28m-7-7 7 7 7-7M268 227v28m-7-7 7 7 7-7"/>
    <path d="M363 88h50l-8-7m8 7-8 7M363 134h50l-8-7m8 7-8 7M363 180h50l-8-7m8 7-8 7"/></g></svg>
    <figcaption><span class="k">' . e(ui('construction')) . ' · ' . e(ui('light.front_side')) . '</span></figcaption></figure>';
}


function card_profile(array $p, string $h = 'h3'): string {
    $k = $p['light'] ?? 'unlit'; $lit = is_lit($k); $t = tr($p['title']); $sub = tr($p['subtitle'] ?? []);
    return '<li class="pcard" data-group="' . e($p['group']) . '" data-kind="' . e($k) . '"><a href="' . e(url('/' . $p['slug'] . '/')) . '"><span class="pcard-img">' . profile_cover($p, "$t, $sub") . '</span>'
        . '<span class="pcard-body"><' . $h . ' class="pcard-t">' . e($t) . '</' . $h . '><span class="pcard-s">' . e($sub) . '</span><span class="tag' . ($lit ? ' tag-lit' : '') . '">' . ($lit ? icon('bolt', 'ic ic-xs') : '') . e(ui('light.' . $k)) . '</span></span></a>'
        . '<button type="button" class="cmp-t" data-cmp="' . e($p['slug']) . '" aria-pressed="false" aria-label="' . e(ui('cmp.add') . ': ' . $t) . '" title="' . e(ui('cmp.add')) . '">' . icon('compare', 'ic ic-s') . '</button></li>';
}
function card_story(array $s, string $h = 'h3'): string {
    $cover = media($s['cover'] ?? '');
    $ratio = round(($cover['w'] ?? 4) / max(1, $cover['h'] ?? 3), 4);
    return '<li class="scard" style="--ratio:' . $ratio . '"><a href="' . e(url('/' . $s['slug'] . '/')) . '"><span class="scard-img">' . img($s['cover'] ?? null, tr($s['title']), '', false, '(min-width: 1100px) 33vw, (min-width: 640px) 50vw, 100vw') . '</span>'
        . '<span class="scard-body"><' . $h . ' class="scard-t">' . e(tr($s['title'])) . '</' . $h . '><span class="k">' . e(tr($s['kicker'] ?? [])) . '</span><span class="more">' . e(ui('read_story')) . ' ' . icon('arrow', 'ic ic-s') . '</span></span></a></li>';
}
function cta_band(array $c = []): string {
    $phone = settings()['hero_phone'] ?? '';
    return '<section class="band band-dark"><div class="wrap band-in"><div><h2 class="h2">' . e(tr($c['title'] ?? []) ?: ui('cta.title')) . '</h2><p>' . e(tr($c['text'] ?? []) ?: ui('cta.text')) . '</p></div>'
        . '<div class="band-act"><a class="btn btn-light" href="' . e(url('/contact/')) . '#quote">' . e(ui('start_request')) . ' ' . icon('arrow', 'ic ic-s') . '</a>'
        . ($phone ? '<a class="btn btn-ghost-light" href="tel:' . e(preg_replace('/[^\d+]/', '', $phone)) . '">' . icon('phone', 'ic ic-s') . e($phone) . '</a>' : '') . '</div></div></section>';
}
function home_photos(array $hero): string {
    $ids = array_unique(array_merge([$hero['image'] ?? ''], $hero['images'] ?? []));
    $links = $caption = '';
    $count = 0;
    foreach ($ids as $id) {
        if (!$m = media($id)) continue;
        $first = $links === '';
        $sizes = '(min-width: 1440px) 724px, (min-width: 900px) 51vw, 100vw';
        $count++;
        $alt = tr($m['alt'] ?? []) ?: ui('nav.projects') . ' · Reclame Fabriek';
        if ($first) $caption = $alt;
        $links .= '<a href="' . e(media_big($id)) . '" data-lb-item data-cap="' . e($alt) . '">'
                . img($id, $alt, '', $first, $sizes) . '<span class="zoom">' . icon('zoom', 'ic ic-s') . '</span></a>';
    }
    if (!$links) return '';
    $controls = $count < 2 ? '' : '<div class="showcase-controls" hidden>'
        . '<button type="button" data-photo-step="-1" aria-label="' . e(ui('prev')) . '">' . icon('arrow', 'ic ic-s ic-flip') . '</button>'
        . '<button type="button" data-photo-step="1" aria-label="' . e(ui('next')) . '">' . icon('arrow', 'ic ic-s') . '</button></div>';
    return '<figure class="showcase" aria-label="' . e(ui('nav.projects')) . '"><div class="hero-photos" data-lb-group>' . $links . '</div>'
        . '<figcaption><span aria-live="polite" aria-atomic="true">' . e($caption) . '</span>' . $controls . '</figcaption></figure>';
}
function phead_media(array $head): string {
    return media($head['image'] ?? null) ? '<div class="phead-media" aria-hidden="true">' . img($head['image'], '', '', true, '(min-width: 880px) 44vw, 100vw') . '</div>' : '';
}
function motion_btn(string $cls = ''): string {
    return '<button class="mo-btn ' . e($cls) . '" type="button" data-motion-toggle aria-pressed="false"><span class="mo-p" aria-hidden="true"></span><span class="mo-t" data-on="' . e(ui('motion.play')) . '" data-off="' . e(ui('motion.pause')) . '">' . e(ui('motion.pause')) . '</span></button>';
}
/** Factory film strip: two rows drifting in opposite directions; every photo opens in the viewer. */
function film_html(array $ids, string $alt): string {
    $ids = array_values(array_filter($ids, fn($i) => (bool)media($i))); if (!$ids) return '';
    $rows = array_chunk($ids, (int)ceil(count($ids) / 2)); $o = '';
    foreach ($rows as $r => $row) {
        $a = '';
        foreach ($row as $id) {
            $cap = tr(media($id)['alt'] ?? []) ?: $alt;
            $a .= '<li><a href="' . e(media_big($id)) . '" data-lb-item data-cap="' . e($cap) . '">' . img($id, $alt, '', false, '(min-width: 900px) 300px, 45vw') . '</a></li>';
        }
        $o .= '<div class="film-row' . ($r ? ' film-rev' : '') . '"><div class="film-track"><ul class="film-run">' . $a . '</ul></div></div>';   // the seamless-loop copy is added by site.js (full motion only)
    }
    return '<div class="film" data-lb-group data-film tabindex="0" aria-label="' . e(ui('film_label')) . '">' . $o . '</div>';
}
/** Profile rail: every profile in one horizontal, snap-scrolling strip. */
function rail_html(array $profiles): string {
    if (!$profiles) return '';
    $nL = count(array_filter($profiles, fn($p) => $p['group'] === 'letters')); $nB = count($profiles) - $nL;
    return '<div class="rail" data-rail><div class="rail-top"><div class="rail-tabs" role="group" aria-label="' . e(ui('filter.label')) . '">'
        . '<button type="button" class="chip" data-rail-go="letters" aria-pressed="true">' . e(ui('box_letters')) . ' <small>' . $nL . '</small></button>'
        . ($nB ? '<button type="button" class="chip" data-rail-go="lightbox" aria-pressed="false">' . e(ui('lightboxes')) . ' <small>' . $nB . '</small></button>' : '')
        . '</div><div class="rail-nav"><button type="button" class="rail-b" data-rail-prev aria-label="' . e(ui('prev')) . '">' . icon('arrow', 'ic ic-s ic-flip') . '</button><button type="button" class="rail-b" data-rail-next aria-label="' . e(ui('next')) . '">' . icon('arrow', 'ic ic-s') . '</button></div></div>'
        . '<ul class="pcards rail-list" data-rail-list tabindex="0" aria-label="' . e(ui('nav.profiles')) . '">' . implode('', array_map(fn($p) => card_profile($p, 'h3'), $profiles)) . '</ul><div class="rail-bar" aria-hidden="true"><i data-rail-bar></i></div></div>';
}

/* ---------- Anatomy of a box letter: the layers of this profile, taken apart and put back together (scroll-driven, with a button) ---------- */
const ANAT_LAYERS = ['frame' => ['Aluminium Clamping Face-Frame'], 'back' => ['Back'], 'led' => ['LED components', 'LED'], 'sides' => ['Sides'], 'trim' => ['Signtrim', 'Internal trim', 'Trim'], 'face' => ['Face panels', 'NEON imitation', 'Neon imitation', 'Face']];
function anat_specs(array $p): array {
    $out = [];
    foreach (ANAT_LAYERS as $k => $names) foreach ($p['specs'] ?? [] as $s) {
        $en = (string)($s['label']['en'] ?? '');
        foreach ($names as $n) if (strcasecmp($en, $n) === 0 || stripos($en, $n) === 0) { $out[$k] = $s; break 2; }
    }
    return $out;
}
function anatomy_html(array $p): string {
    // A generic exploded channel letter would misrepresent these solid or rounded letters.
    if (in_array($p['slug'] ?? '', ['profile-9', 'profile-a10-20-30'], true)) return '';
    if (($p['group'] ?? '') !== 'letters') return '';
    $sp = anat_specs($p); if (!isset($sp['sides']) && !isset($sp['face'])) return '';
    $k = $p['light'] ?? 'unlit';
    $R = 'M0,0H60C82,0 95,13 95,32C95,47 86,57 73,61L98,100H72L50,64H26V100H0Z M26,22V43H58C66,43 70,38 70,32C70,26 66,22 58,22Z';
    $order = ['back', 'led', 'sides', 'trim', 'face'];
    if (isset($sp['frame'])) $order[] = 'frame';
    if (!isset($sp['trim']) || in_array($p['slug'], ['profile-5s','profile-7s','profile-7b'], true)) $order = array_values(array_diff($order, ['trim']));
    $g = ''; $li = ''; $n = 0;
    foreach ($order as $i => $L) {
        $n++;
        $inner = match ($L) {
            'back' => '<path class="an-back" d="' . $R . '"/>',
            'led' => '<g class="an-led">' . implode('', array_map(fn($xy) => '<rect x="' . $xy[0] . '" y="' . $xy[1] . '" width="9" height="5" rx="1.5"/>', [[6, 8], [6, 30], [6, 52], [6, 76], [34, 8], [58, 8], [78, 22], [62, 48], [74, 78], [32, 50]])) . '</g>',
            'sides' => '<g class="an-sides">' . implode('', array_map(fn($z) => '<path d="' . $R . '" transform="translate(' . (-$z * 0.9) . ' ' . (-$z * 0.45) . ')"/>', range(1, 7))) . '</g>',
            'frame' => '<path class="an-trim" d="' . $R . '"/>',
            'trim' => '<path class="an-trim" d="' . $R . '"/>',
            'face' => '<path class="an-face" d="' . $R . '"/>' . ($k === 'neon' ? '<path class="an-tube" d="M13,92V12H58C74,12 83,21 83,32C83,44 74,52 58,52H38L82,92"/>' : ''),
        };
        $g .= '<g class="an-l an-' . $L . '" style="--i:' . $i . '"><g transform="matrix(1,-.22,0,1,0,0)">' . $inner . '</g><circle class="an-dot" cx="104" cy="-14" r="7"/><text class="an-num" x="104" y="-10.5">' . $n . '</text></g>';
        $s = $sp[$L] ?? null;
        $label = $s ? tr($s['label']) : ui('anat.' . $L);
        $val = $s ? inline(tr($s['value'])) : '';
        $li .= '<li style="--i:' . $i . '"><b class="an-n">' . $n . '</b><span><b>' . e($label) . '</b>' . ($val ? '<br><span class="an-v">' . $val . '</span>' : '') . '</span></li>';
    }
    $lit = is_lit($k);
    $svg = '<svg class="an-svg" viewBox="-60 -70 300 230" role="img" aria-label="' . e(ui('anat.title', ['x' => tr($p['title'])])) . '"><defs><filter id="anGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter></defs>'
         . '<g class="an-wall"><path class="an-halo" d="' . $R . '" transform="matrix(1,-.22,0,1,0,0)"/></g><g class="an-stack">' . $g . '</g></svg>';
    return '<section class="sec anat" data-anat data-light="' . e($k) . '"' . ($lit ? ' data-lit' : '') . '><div class="wrap anat-in"><div class="anat-txt"><p class="k' . ($lit ? ' k-lit' : '') . '">' . e(ui('anat.kicker')) . '</p><h2 class="h2">' . e(ui('anat.title', ['x' => tr($p['title'])])) . '</h2><p>' . e(ui('anat.text')) . '</p>'
        . '<ol class="anat-list">' . $li . '</ol><button type="button" class="btn btn-line" data-anat-toggle aria-pressed="false" data-on="' . e(ui('anat.together')) . '" data-off="' . e(ui('anat.apart')) . '">' . e(ui('anat.apart')) . '</button></div>'
        . '<figure class="anat-fig">' . $svg . '</figure></div></section>';
}

function pick(string $type, array $slugs): array { $all = items($type); $o = []; foreach ($slugs as $s) if (isset($all[$s])) $o[] = $all[$s]; return $o; }

function ticker(array $items): string {
    $w = []; foreach ($items as $x) { $t = tr($x['text'] ?? []); if ($t !== '') $w[] = $t; }
    if (!$w) return '';
    return '<div class="ticker"><ul class="wrap ticker-run"><li>' . implode('</li><li>', array_map('e', $w)) . '</li></ul></div>';
}

/* ---------------- pages ---------------- */
function process_html(array $pc): string {
    $steps = '';
    foreach (array_values($pc['items'] ?? []) as $i => $x) {
        $steps .= '<li class="proc-step"><span class="proc-ic">' . icon(['proof', 'cnc', 'bender', 'spray', 'led-module', 'truck'][$i] ?? 'spark') . '</span>'
                . '<h3 class="h4">' . e(tr($x['title'] ?? [])) . '</h3><p>' . inline(tr($x['text'] ?? [])) . '</p></li>';
    }
    if (!$steps) return '';
    return '<section class="sec proc" id="process"><div class="wrap"><div class="proc-head"><div>' . sec_h($pc) . '<a class="lnk" href="' . e(url('/contact/')) . '#quote">' . e(ui('cta.quote')) . ' ' . icon('arrow', 'ic ic-s') . '</a></div>'
         . '<figure class="proc-fig">' . img($pc['image'] ?? '17', ui('proc.fig'), '', false, '(min-width:900px) 42vw, 100vw')
         . '<figcaption>' . e(ui('proc.fig')) . '</figcaption></figure></div>'
         . '<ol class="proc-line">' . $steps . '</ol></div></section>';
}
function page_home(): string {
    $c = page_data('home'); $h = $c['hero'] ?? [];
    $n = count(items('profiles'));
    $st = ''; foreach ($c['stats']['items'] ?? [] as $x) $st .= '<li><b>' . e(str_replace('{profiles}', (string)$n, $x['value'] ?? '')) . '</b><span>' . e(tr($x['label'] ?? [])) . '</span></li>';
    $sv = '';
    foreach ($c['services']['items'] ?? [] as $x) {
        $u = $x['link_url'] ?? '';
        $ic = ICON_ALIAS[$x['icon'] ?? ''] ?? ($x['icon'] ?? 'lightbox');
        $photo = !in_array($ic, ['box-letter', 'cnc', 'lab', 'chair'], true) && media($x['image'] ?? null);
        $sv .= '<li class="svc' . ($photo ? ' svc-photo' : '') . '">'
            . ($photo ? '<figure class="svc-img">' . img($x['image'], tr($x['title'] ?? []), '', false, '(min-width: 760px) 50vw, 100vw') . '</figure>' : '')
            . '<div aria-hidden="true" class="svc-ic">' . icon($ic)
            . '</div><h3 class="h3">' . e(tr($x['title'] ?? [])) . '</h3><p>' . inline(tr($x['text'] ?? [])) . '</p>'
            . ($u ? '<a class="lnk" href="' . e(link_url($u)) . '"' . ext_attr($u) . '>' . e(tr($x['link_label'] ?? [])) . ' ' . icon(ext_attr($u) ? 'ext' : 'arrow', 'ic ic-s') . '</a>' : '') . '</li>';
    }
    $cl = $c['clients'] ?? []; $pr = $c['profiles'] ?? []; $sp = $c['special'] ?? []; $fa = $c['factory'] ?? []; $tm = $c['team'] ?? []; $sb = $c['subscribe'] ?? [];
    $letters = pick('profiles', $pr['letters'] ?? []); $boxes = pick('profiles', $pr['lightboxes'] ?? []);
    $mach = ''; foreach ($fa['machines'] ?? [] as $m) $mach .= '<li>' . e(tr($m['text'] ?? [])) . '</li>';
    $team = ''; foreach ($tm['gallery'] ?? [] as $id) $team .= '<li>' . img($id, ui('team_alt'), '', false, '180px') . '</li>';
    $rail = ($pr['show'] ?? 'all') === 'all' ? array_values(items('profiles')) : array_merge($letters, $boxes);
    usort($rail, fn($a, $b) => ($a['group'] === 'letters' ? 0 : 1) <=> ($b['group'] === 'letters' ? 0 : 1));
    $body = '<section class="hero"><div class="wrap hero-in"><div class="hero-copy">'
      . '<p class="hero-kicker">' . e(tr($h['eyebrow'] ?? [])) . '</p>'
      . '<h1 class="h0">' . e(tr($h['title'] ?? [])) . '</h1>'
      . '<p class="lead">' . e(tr($h['lead'] ?? [])) . '</p>'
      . '<div class="hero-act"><a class="btn btn-dark" href="' . e(url('/product-profiles/')) . '">' . e(tr($h['btn1'] ?? [])) . '</a>'
      . '<a class="lnk" href="' . e(url('/projects/')) . '">' . e(tr($h['btn2'] ?? [])) . ' ' . icon('arrow', 'ic ic-s') . '</a></div>'
      . '</div>' . home_photos($h) . '</div></section>'
      . ticker($c['ticker']['items'] ?? [])
      . '<section class="sec" id="profiles"><div class="wrap"><header class="sec-h sec-h-row"><div><h2 class="h2">' . e(tr($pr['title'] ?? [])) . '</h2></div><a class="lnk" href="' . e(url('/product-profiles/')) . '">' . e(ui('all_profiles', ['n' => $n])) . ' ' . icon('arrow', 'ic ic-s') . '</a></header>'
      . rail_html($rail) . '</div></section>'
      . '<section class="sec" id="special"><div class="wrap">' . sec_h($sp) . '<ul class="scards scards-light">' . implode('', array_map('card_story', pick('stories', $sp['stories'] ?? []))) . '</ul>'
      . '<div class="center"><a class="btn btn-line" href="' . e(url('/projects/')) . '">' . e(tr($sp['button'] ?? [])) . ' ' . icon('arrow', 'ic ic-s') . '</a></div></div></section>'
      . '<section class="sec" id="services"><div class="wrap">' . sec_h($c['services'] ?? []) . '<ul class="svcs">' . $sv . '</ul></div></section>'
      . process_html($c['process'] ?? [])
      . '<section class="sec sec-alt" id="clients"><div class="wrap split"><div><p class="k">' . e(tr($cl['kicker'] ?? [])) . '</p><h2 class="h2">' . e(tr($cl['title'] ?? [])) . '</h2><p>' . inline(tr($cl['text'] ?? [])) . '</p>'
      . '<a class="lnk" href="' . e(url('/projects/')) . '#partners">' . e(tr($cl['link_label'] ?? [])) . ' ' . icon('arrow', 'ic ic-s') . '</a></div><figure class="clients">' . img($cl['image'] ?? null, ui('clients_alt')) . '</figure></div></section>'
      . ($st ? '<section class="stats"><div class="wrap"><ul>' . $st . '</ul></div></section>' : '')
      . '<section class="sec" id="factory"><div class="wrap"><header class="sec-h"><p class="k">' . e(tr($fa['kicker'] ?? [])) . '</p><h2 class="h2">' . e(tr($fa['title'] ?? [])) . '</h2></header><div class="split split-top"><div><p>' . inline(tr($fa['text'] ?? [])) . '</p>'
      . ($mach ? '<h3 class="h4">' . e(tr($fa['machines_title'] ?? [])) . '</h3><ul class="mach">' . $mach . '</ul>' : '') . '</div><div class="factory-side">' . img($fa['image'] ?? '8', tr($fa['title'] ?? [])) . '</div></div></div>' . film_html($fa['gallery'] ?? [], 'Reclame Fabriek') . '</section>'
      . ($team ? '<section class="sec sec-alt" id="team"><div class="wrap"><header class="sec-h"><p class="k">' . e(tr($tm['kicker'] ?? [])) . '</p><h2 class="h2">' . e(tr($tm['title'] ?? [])) . '</h2></header></div><div class="team-wrap"><ul class="team" tabindex="0" aria-label="' . e(ui('team_scroll')) . '">' . $team . '</ul></div></section>' : '')
      . (getenv('RF_NO_MAIL') === '1' ? '' : '<section class="sec" id="subscribe"><div class="wrap news"><div><p class="k">' . e(tr($sb['kicker'] ?? [])) . '</p><h2 class="h2">' . e(tr($sb['title'] ?? [])) . '</h2><p>' . inline(tr($sb['text'] ?? [])) . '</p></div>'
      . '<form class="news-form" action="/api/contact" method="post" data-form><input type="hidden" name="type" value="subscribe"><input type="hidden" name="lang" value="' . lang() . '"><label class="hp" aria-hidden="true">' . e(ui('f.leave')) . '<input name="website" tabindex="-1" autocomplete="off"></label>'
      . '<label class="fld"><span>' . e(ui('f.work_email')) . '</span><input type="email" name="email" required autocomplete="email" placeholder="name@company.com"></label><button class="btn btn-dark" type="submit">' . e(ui('f.subscribe')) . '</button><p class="form-msg" role="status" data-form-msg></p></form></div></section>')
      . cta_band($c['cta'] ?? []);
    return layout(tr($c['seo']['title'] ?? []), tr($c['seo']['description'] ?? []), '/', $body, ['og' => media_big($h['image'] ?? null) ?: null]);
}

function page_profiles(): string {
    $c = page_data('product-profiles'); $all = items('profiles');
    $letters = array_filter($all, fn($p) => $p['group'] === 'letters'); $boxes = array_filter($all, fn($p) => $p['group'] === 'lightbox');
    $kinds = []; foreach ($letters as $p) $kinds[$p['light']] = true;
    $choices = '<option value="">' . e(ui('filter.all')) . '</option>';
    $chips = '';
    foreach (array_keys($kinds) as $k) {
        $choices .= '<option value="' . e($k) . '">' . e(ui('light.' . $k)) . '</option>';
        $chips .= '<button type="button" class="chip" data-filter-kind="' . e($k) . '" aria-pressed="false">' . icon(light_icon($k), 'ic ic-s') . e(ui('light.' . $k)) . '</button>';
    }
    $rows = ''; foreach ($c['common']['rows'] ?? [] as $r) $rows .= '<dt>' . e(tr($r['label'] ?? [])) . '</dt><dd>' . inline(tr($r['text'] ?? [])) . '</dd>';
    $GLOBALS['NAV_CUR'] = '/product-profiles/';
    $ph = phead_media($c['head'] ?? []);
    $body = '<section class="phead profile-intro' . ($ph ? ' phead-dark phead-photo' : '') . '">' . $ph . '<div class="wrap">' . crumbs([[ui('nav.profiles'), null]]) . '<h1 class="h1">' . e(tr($c['head']['title'] ?? [])) . '</h1><p class="lead-s">' . inline(tr($c['head']['lead'] ?? [])) . '</p></div></section>'
      . '<section class="sec sec-tight"><div class="wrap" data-filter><div class="filters" role="group" aria-label="' . e(ui('filter.label')) . '">'
      . '<button type="button" class="chip" data-filter-group="all" aria-pressed="true">' . e(ui('filter.all')) . ' <small>' . count($all) . '</small></button>'
      . '<button type="button" class="chip" data-filter-group="letters" aria-pressed="false">' . e(ui('box_letters')) . ' <small>' . count($letters) . '</small></button>'
      . '<button type="button" class="chip" data-filter-group="lightbox" aria-pressed="false">' . e(ui('lightboxes')) . ' <small>' . count($boxes) . '</small></button><span class="filters-sep" aria-hidden="true"></span>' . $chips
      . '<label class="light-select">' . e(ui('cmp.light')) . '<select data-light-select>' . $choices . '</select></label></div>'
      . '<p class="filter-count" role="status" data-filter-count></p>'
      . ($letters ? '<h2 class="h4 sub" data-grp-h="letters">' . e(ui('box_letters')) . '</h2><ul class="pcards">' . implode('', array_map('card_profile', $letters)) . '</ul>' : '')
      . ($boxes ? '<h2 class="h4 sub" data-grp-h="lightbox">' . e(ui('lightboxes')) . '</h2><ul class="pcards">' . implode('', array_map('card_profile', $boxes)) . '</ul>' : '') . '</div></section>'
      . ($rows ? '<section class="sec sec-alt"><div class="wrap split"><div><p class="k">' . e(tr($c['common']['kicker'] ?? [])) . '</p><h2 class="h2">' . e(tr($c['common']['title'] ?? [])) . '</h2></div><dl class="specs specs-wide">' . $rows . '</dl></div></section>' : '')
      . cta_band($c['cta'] ?? []);
    return layout(ui('nav.profiles'), tr($c['seo']['description'] ?? []), '/product-profiles/', $body);
}

function page_profile(array $p): string {
    $t = tr($p['title']); $sub = tr($p['subtitle'] ?? []); $box = $p['group'] === 'lightbox'; $grp = $box ? ui('lightboxes') : ui('box_letters');
    $intro = trim(tr($p['intro'] ?? []));
    $heading = $intro !== '' && $sub !== '' ? $t . ' – ' . $sub : $t;
    $rows = '';
    if (!empty($p['size'])) $rows .= '<dt>' . e(ui('letter_height')) . '</dt><dd>' . e(mm($p['size'])) . '</dd>';
    if (!empty($p['depth'])) $rows .= '<dt>' . e(ui('depths')) . '</dt><dd>' . e(mm($p['depth'])) . '<br><small>' . e(ui(($p['custom_depth'] ?? true) ? 'custom_depth' : 'no_custom_depth')) . '</small></dd>';
    foreach ($p['specs'] ?? [] as $s) $rows .= '<dt>' . e(tr($s['label'] ?? [])) . '</dt><dd>' . inline(tr($s['value'] ?? [])) . '</dd>';
    if ($rows) $rows .= '<dt>' . e(ui('mounting')) . '</dt><dd>' . inline(ui('mount_text')) . '</dd>';
    $note = tr($p['note'] ?? []);
    $ral = in_array($p['slug'], ['profile-7b','profile-8p','profile-9','profile-flexible-led-neon'], true) ? '' : (settings()['ral_image'] ?? '');
    $spec = ($rows ? '<dl class="specs">' . $rows . '</dl>' . finish_palette($p['slug']) . (in_array($p['slug'], ['profile-7b','profile-8p','profile-9'], true) ? '' : '<h3 class="h4">' . e(ui('customisation')) . '</h3><p class="small">' . inline(ui('custom_text')) . '</p>') : '')
          . (media($ral) ? '<figure class="ral">' . img($ral, ui('ral_alt'), '', false, '320px') . '<figcaption>' . e(ui('ral_title')) . '</figcaption></figure>' : '')
          . (($note || !$rows) ? '<div class="note">' . rich($note ?: ui('lightbox_note')) . '</div>' : '');
    $others = array_values(array_filter(items('profiles'), fn($o) => $o['group'] === $p['group'] && $o['slug'] !== $p['slug']));
    usort($others, fn($a, $b) => (int)($a['light'] !== $p['light']) <=> (int)($b['light'] !== $p['light']));
    $vid = !empty($p['video']) ? video_html($p['video'], $p['cover'] ?? null, $t) : '';
    $gal = gallery_html($p['gallery'] ?? [], $t);
    $lit = is_lit($p['light'] ?? 'unlit');
    $GLOBALS['NAV_CUR'] = '/product-profiles/';
    $body = '<section class="phead phead-prod"><div class="wrap prod"><div class="prod-txt">' . crumbs([[ui('nav.profiles'), '/product-profiles/'], [$t, null]])
      . '<p class="k">' . e($grp) . '</p><h1 class="h1">' . e($heading) . '</h1>'
      . ($intro !== '' ? '<div class="prose">' . rich($intro) . '</div>' : '<p class="lead-s">' . e($sub) . '</p>')
      . '<p><span class="tag' . ($lit ? ' tag-lit' : '') . '">' . ($lit ? icon('bolt', 'ic ic-xs') : '') . e(ui('light.' . ($p['light'] ?? 'unlit'))) . '</span></p>'
      . '<div class="hero-act"><a class="btn btn-dark" href="' . e(url('/contact/')) . '?profile=' . e(rawurlencode($p['slug'])) . '#quote">' . e(ui('ask_price')) . ' ' . icon('arrow', 'ic ic-s') . '</a></div>'
      . ($p['slug'] === 'profile-2-neon-ng' ? '<a class="lnk" href="' . e(url('/led-glass-neon/')) . '">LED Glass Neon™ →</a>' : '') . '</div>'
      . '<figure class="prod-img">' . profile_cover($p, "$t, $sub", true) . '</figure></div></section>'
      . '<section class="sec sec-tight"><div class="wrap split split-top"><div><h2 class="h3">' . e(ui('spec')) . '</h2>' . $spec . '</div><div>'
      . '<figure class="lightcard">' . lottie('rf_light_' . (['front_side'=>'side','multi'=>'side','bulb'=>'frontlit'][$p['light'] ?? ''] ?? ($p['light'] ?? 'unlit')), ui('light.' . ($p['light'] ?? 'unlit')), 'lt-light', '<span class="lt-fb">' . icon(light_icon($p['light'] ?? 'unlit'), 'ic ic-xl') . '</span>', ['loop' => 60]) . '<figcaption><span class="k k-lit">' . e(ui('how_lights')) . '</span><b>' . e(ui('light.' . ($p['light'] ?? 'unlit'))) . '</b></figcaption></figure>'
      . ($p['slug'] === 'profile-8' ? profile8_section() : '')
      . (media($p['diagram'] ?? null) ? '<figure class="diagram">' . img($p['diagram'], ui('construction') . ': ' . $t, '', false, '(min-width: 1100px) 40vw, 100vw') . '<figcaption><span class="k">' . e(ui('construction')) . '</span></figcaption></figure>' : '')
      . ($vid ? '<h2 class="h3">' . e(ui('see_made')) . '</h2>' . $vid : '') . '</div></div></section>' . (media($p['cover'] ?? null) ? anatomy_html($p) : '')
      . ($gal ? '<section class="sec sec-alt"><div class="wrap"><h2 class="h3">' . e(ui('made_with', ['x' => $t])) . '</h2>' . $gal . '</div></section>' : '')
      . ($others ? '<section class="sec"><div class="wrap"><header class="sec-h sec-h-row"><h2 class="h3">' . e($box ? ui('other_lightboxes') : ui('other_letters')) . '</h2><a class="lnk" href="' . e(url('/product-profiles/')) . '">' . e(ui('all_profiles_short')) . ' ' . icon('arrow', 'ic ic-s') . '</a></header><ul class="pcards">' . implode('', array_map('card_profile', array_slice($others, 0, 4))) . '</ul></div></section>' : '')
      . cta_band();
    $desc = tr($p['seo']['description'] ?? []) ?: "$t: $sub." . (!empty($p['size']) ? ' ' . ui('letter_height') . ' ' . mm($p['size']) . '.' : '') . ' Reclame Fabriek, Daugavpils.';
    return layout($heading, $desc, '/' . $p['slug'] . '/', $body, ['og' => media_big($p['cover'] ?? null) ?: PROFILE_LOGO]);
}

function page_projects(): string {
    $c = page_data('projects'); $f = $c['film'] ?? []; $g = $c['gallery'] ?? []; $pa = $c['partners'] ?? [];
    $GLOBALS['NAV_CUR'] = '/projects/';
    $ph = phead_media($c['head'] ?? []);
    $body = '<section class="phead phead-dark' . ($ph ? ' phead-photo' : '') . '">' . $ph . '<div class="wrap">' . crumbs([[ui('nav.projects'), null]]) . '<h1 class="h1">' . e(tr($c['head']['title'] ?? [])) . '</h1><p class="lead-s">' . inline(tr($c['head']['lead'] ?? [])) . '</p></div></section>'
      . '<section class="sec"><div class="wrap">' . sec_h($c['stories'] ?? []) . '<ul class="scards scards-light">' . implode('', array_map('card_story', items('stories'))) . '</ul></div></section>'
      . (!empty($f['video']) ? '<section class="sec sec-alt"><div class="wrap split split-top"><div><p class="k">' . e(tr($f['kicker'] ?? [])) . '</p><h2 class="h2">' . e(tr($f['title'] ?? [])) . '</h2><p>' . inline(tr($f['text'] ?? [])) . '</p></div>' . video_html($f['video'], $f['poster'] ?? null, 'Reclame Fabriek') . '</div></section>' : '')
      . (!empty($g['images']) ? '<section class="sec"><div class="wrap">' . sec_h($g) . gallery_html($g['images'], 'Reclame Fabriek') . '</div></section>' : '')
      . '<section class="sec sec-alt" id="partners"><div class="wrap split"><div><p class="k">' . e(tr($pa['kicker'] ?? [])) . '</p><h2 class="h2">' . e(tr($pa['title'] ?? [])) . '</h2><p>' . inline(tr($pa['text'] ?? [])) . '</p></div><figure class="clients">' . img($pa['image'] ?? null, ui('clients_alt')) . '</figure></div></section>'
      . cta_band($c['cta'] ?? []);
    return layout(ui('nav.projects'), tr($c['seo']['description'] ?? []), '/projects/', $body);
}

function page_story(array $s): string {
    $fb = false; $bodyText = tr($s['body'] ?? [], null, $fb);
    $fbNote = ($fb && $bodyText) ? '<p class="note-lang">' . e(ui('story_en_only')) . '</p>' : '';
    $ims = array_values(array_filter($s['gallery'] ?? [], fn($x) => $x !== ($s['cover'] ?? '')));
    $all = array_values(items('stories')); $i = 0; foreach ($all as $k => $x) if ($x['slug'] === $s['slug']) $i = $k;
    $nxt = $all ? $all[($i + 1) % count($all)] : null;
    $GLOBALS['NAV_CUR'] = '/projects/';
    $t = tr($s['title']);
    $body = '<article><section class="phead phead-story"><div class="wrap">' . crumbs([[ui('nav.projects'), '/projects/'], [ui('project_story'), null]]) . '<h1 class="h1">' . e($t) . '</h1><p class="k">' . e(tr($s['kicker'] ?? [])) . '</p></div>'
      . '<figure class="story-cover wrap">' . img($s['cover'] ?? null, $t, '', true, '(min-width: 880px) 52vw, 100vw') . '</figure></section>'
      . '<section class="sec sec-tight"><div class="wrap story"><div class="prose"' . ($fb ? ' lang="' . e(default_lang()) . '"' : '') . '>' . $fbNote . rich($bodyText) . '</div><aside class="story-side">'
      . (!empty($s['video']) ? '<h2 class="h4">' . e(ui('video')) . '</h2>' . video_html($s['video'], $ims[0] ?? ($s['cover'] ?? null), $t) : '')
      . ($ims ? '<h2 class="h4">' . e(ui('photos')) . '</h2>' . gallery_html($ims, $t, 'gal gal-2') : '') . '</aside></div></section></article>'
      . ($nxt && $nxt['slug'] !== $s['slug'] ? '<section class="sec sec-alt"><div class="wrap nextp"><p class="k">' . e(ui('next_story')) . '</p><a class="nextp-a" href="' . e(url('/' . $nxt['slug'] . '/')) . '"><span class="h3">' . e(tr($nxt['title'])) . '</span>' . icon('arrow') . '</a></div></section>' : '')
      . cta_band(page_data('projects')['cta'] ?? []);
    $desc = tr($s['seo']['description'] ?? []) ?: mb_substr(strip_tags(preg_replace('/\*\*/', '', explode("\n", $bodyText)[0])), 0, 155);
    return layout($t, $desc, '/' . $s['slug'] . '/', $body, ['og' => media_big($s['cover'] ?? null) ?: null]);
}

function page_led_glass_neon(): string {
    $c = page_data('led-glass-neon');
    $profile = items('profiles')['profile-2-neon-ng'] ?? null;
    $head = $c['head'] ?? [];
    $title = tr($head['title'] ?? []) ?: 'LED Glass Neon™';
    $photos = '';
    foreach (array_values($head['images'] ?? []) as $i => $id) {
        if (!$im = media($id)) continue;
        $alt = tr($im['alt'] ?? []) ?: $title;
        $photos .= '<a class="neon-photo" href="' . e(media_big($id)) . '" data-lb-item data-cap="' . e($alt) . '">'
            . img($id, $alt, '', $i === 0, '(min-width: 1280px) 460px, (min-width: 800px) 35vw, 100vw') . '</a>';
    }
    $features = '';
    foreach (preg_split('/\R/u', tr($c['features']['list'] ?? [])) as $line) {
        if (trim($line) !== '') $features .= '<li>' . e(trim($line)) . '</li>';
    }
    $GLOBALS['NAV_CUR'] = '/led-glass-neon/';
    $body = '<article class="wrap neon-page"><h1 class="h1">' . e($title) . '</h1>'
        . '<div class="neon-grid"><div class="neon-media" data-lb-group>' . $photos . '</div><div class="neon-copy">'
        . '<section class="neon-intro"><h2><img src="/assets/brand/rf-logo-original-160.png" width="46" height="46" alt="">LED Glass Neon™</h2>'
        . '<p class="neon-lead">' . e(tr($head['subtitle'] ?? [])) . '<br>' . e(tr($head['lead'] ?? [])) . '</p>'
        . rich(tr($head['body'] ?? [])) . '</section>'
        . '<section class="neon-features"><h2>' . e(tr($c['features']['title'] ?? [])) . '</h2><ul>' . $features . '</ul></section>'
        . '<section class="neon-production"><h2>' . e(tr($c['production']['title'] ?? [])) . '</h2>' . rich(tr($c['production']['body'] ?? [])) . '</section>'
        . '<section class="neon-partnership"><h2>' . e(tr($c['partnership']['title'] ?? [])) . '</h2>' . rich(tr($c['partnership']['body'] ?? []))
        . '<p><strong>' . e(tr($c['partnership']['closing'] ?? [])) . '</strong></p>'
        . '<div class="hero-act"><a class="btn btn-dark" href="' . e(url('/contact/')) . '?profile=profile-2-neon-ng#quote">' . e(ui('cta.quote')) . '</a>'
        . ($profile ? '<a class="lnk" href="' . e(url('/' . $profile['slug'] . '/')) . '">' . e(tr($profile['title'])) . ' ' . icon('arrow', 'ic ic-s') . '</a>' : '') . '</div>'
        . '</section></div></div></article>';
    return layout(tr($c['seo']['title'] ?? []) ?: $title, tr($c['seo']['description'] ?? []), '/led-glass-neon/', $body,
        ['og' => media_big($head['images'][0] ?? null)]);
}

function page_research(): string {
    $c = page_data('signage-research'); $in = $c['intro'] ?? []; $m = $c['materials'] ?? []; $lg = $c['lumisign-control'] ?? [];
    $tl = ''; foreach ($m['items'] ?? [] as $x) $tl .= '<li class="tech"' . (($x['icon'] ?? '') === 'neon' ? ' id="led-glass-neon"><a class="product-name" href="' . e(url('/led-glass-neon/')) . '">LED Glass Neon™ →</a>' : '>') . '<h3 class="h3">' . e(tr($x['title'] ?? [])) . '</h3><p>' . inline(tr($x['text'] ?? [])) . '</p>' . (($x['icon'] ?? '') === 'controller' ? '<a class="lnk" href="' . e(url('/lumisign-control/')) . '">LumiSign Control™ →</a>' : '') . '</li>';
    $u = $lg['url'] ?? '';
    $GLOBALS['NAV_CUR'] = '/signage-research/';
    $ph = phead_media($c['head'] ?? []);
    $body = '<section class="phead phead-dark' . ($ph ? ' phead-photo' : '') . '">' . $ph . '<div class="wrap">' . crumbs([[ui('nav.research'), null]]) . '<h1 class="h1">' . e(tr($c['head']['title'] ?? [])) . '</h1><p class="lead-s">' . inline(tr($c['head']['lead'] ?? [])) . '</p></div></section>'
      . '<section class="sec"><div class="wrap split split-top research-intro"><div class="prose"><h2 class="h2">' . e(tr($in['title'] ?? [])) . '</h2>' . rich(tr($in['body'] ?? [])) . '</div>' . gallery_html($in['gallery'] ?? [], 'Signage Research', 'gal gal-2 research-media') . '</div></section>'
      . '<section class="sec sec-alt"><div class="wrap">' . sec_h($m) . (tr($m['tech_title'] ?? []) ? '<div class="tech-intro"><h3 class="h3">' . e(tr($m['tech_title'])) . '</h3><p>' . inline(tr($m['tech_text'] ?? [])) . '</p></div>' : '') . '<ul class="techs">' . $tl . '</ul></div></section>'
      . '<section class="sec sec-dark"><div class="wrap split research-node"><div><img src="/assets/lumisign-control/LumiSign-Control.webp" width="1657" height="1184" loading="lazy" alt="LumiSign Control Led Node + R10"><h2 class="h2">' . e(tr($lg['title'] ?? [])) . '</h2><p>' . inline(tr($lg['text'] ?? [])) . '</p>'
      . ($u ? '<a class="btn btn-ghost-light" href="' . e(link_url($u)) . '"' . ext_attr($u) . '>' . e(tr($lg['button'] ?? [])) . ' ' . icon(str_starts_with($u, '/') ? 'arrow' : 'ext', 'ic ic-s') . '</a>' : '') . '</div><div><h2 class="h3">' . e(tr($lg['title2'] ?? [])) . '</h2><p>' . inline(tr($lg['text2'] ?? [])) . '</p></div></div></section>'
      . cta_band($c['cta'] ?? []);
    return layout(ui('nav.research'), tr($c['seo']['description'] ?? []), '/signage-research/', $body);
}

/* 2.3 · contact: neon sign + local time in Daugavpils + "open now" (only when the admin has set working hours) */
function contact_live(): string {
    $s = settings(); $from = (string)($s['hours_from'] ?? ''); $to = (string)($s['hours_to'] ?? ''); $days = (string)($s['hours_days'] ?? '1-5');
    $cfg = preg_match('/^\d{2}:\d{2}$/', $from) && preg_match('/^\d{2}:\d{2}$/', $to) ? ['from' => $from, 'to' => $to, 'days' => $days] : null;
    return '<div class="live" data-live data-tz="Europe/Riga"' . ($cfg ? ' data-hours="' . e(json_encode($cfg)) . '"' : '') . ' data-open="' . e(ui('live.open')) . '" data-closed="' . e(ui('live.closed')) . '">'
        . '<div class="live-t"><p class="k">' . e(ui('live.local')) . '</p><p class="live-clock"><time data-live-clock>--:--</time> <span>Daugavpils · UTC+2/+3</span></p>'
        . ($cfg ? '<p class="live-st" data-live-st></p><p class="small">' . e(ui('live.hours', ['from' => $from, 'to' => $to, 'days' => ui('live.days_' . str_replace('-', '_', $days))])) . '</p>' : '') . '</div></div>';
}
function page_contact(): string {
    $c = page_data('contact'); $s = settings();
    $cards = ''; foreach ($s['contacts'] ?? [] as $x) { $tel = preg_replace('/[^\d+]/', '', $x['phone'] ?? ''); $cards .= '<li class="ccard"><p class="k">' . e(tr($x['role'] ?? [])) . '</p><h3 class="h3">' . e($x['name'] ?? '') . '</h3>' . ($tel ? '<a href="tel:' . e($tel) . '">' . icon('phone', 'ic ic-s') . e($x['phone']) . '</a>' : '') . (!empty($x['email']) ? '<a href="mailto:' . e($x['email']) . '">' . icon('mail', 'ic ic-s') . e($x['email']) . '</a>' : '') . '</li>'; }
    $opts = ''; foreach (items('profiles') as $p) $opts .= '<option value="' . e($p['slug']) . '">' . e(tr($p['title'])) . '</option>';
    $opts .= '<option value="cubemobel">' . e(ui('f.furniture')) . '</option><option value="cubecnc">' . e(ui('f.cnc')) . '</option><option value="research">' . e(ui('f.special')) . '</option>';
    $GLOBALS['NAV_CUR'] = '/contact/';
    $ph = phead_media($c['head'] ?? []);
    $body = '<section class="phead' . ($ph ? ' phead-dark phead-photo' : '') . '">' . $ph . '<div class="wrap">' . crumbs([[ui('nav.contact'), null]]) . '<h1 class="h1">' . e(tr($c['head']['title'] ?? [])) . '</h1><p class="lead-s">' . inline(tr($c['head']['lead'] ?? [])) . '</p></div></section>'
      . '<section class="sec sec-tight"><div class="wrap split split-top"><form class="form" id="quote" aria-labelledby="quote-title" action="/api/contact" method="post" data-form><input type="hidden" name="type" value="quote"><input type="hidden" name="lang" value="' . lang() . '">'
      . '<h2 class="h3" id="quote-title">' . e(ui('cta.quote')) . '</h2>'
      . '<label class="hp" aria-hidden="true">' . e(ui('f.leave')) . '<input name="website" tabindex="-1" autocomplete="off"></label>'
      . '<div class="row2"><label class="fld"><span>' . e(ui('f.name')) . ' *</span><input name="name" required autocomplete="name"></label><label class="fld"><span>' . e(ui('f.company')) . '</span><input name="company" autocomplete="organization"></label></div>'
      . '<div class="row2"><label class="fld"><span>' . e(ui('f.email')) . ' *</span><input type="email" name="email" required autocomplete="email"></label><label class="fld"><span>' . e(ui('f.phone')) . '</span><input type="tel" name="phone" autocomplete="tel"></label></div>'
      . '<label class="fld"><span>' . e(ui('f.profile')) . '</span><select name="profile" data-profile><option value="">' . e(ui('f.unsure')) . '</option>' . $opts . '</select></label>'
      . '<label class="fld"><span>' . e(ui('f.message')) . '</span><textarea name="message" rows="6" placeholder="' . e(ui('f.placeholder')) . '">' . e(lg_inquiry()) . '</textarea></label>'
      . '<p class="small">' . inline(ui('f.consent', ['privacy' => url('/privacy-policy/')])) . '</p><button class="btn btn-red" type="submit">' . e(ui('f.send')) . ' ' . icon('arrow', 'ic ic-s') . '</button><p class="form-msg" role="status" data-form-msg></p></form>'
      . '<div>' . contact_live() . '<ul class="ccards">' . $cards . '</ul><div class="map" data-map><div class="map-ph"><p>' . nl2br(e(tr($s['address'] ?? [])), false) . '</p><button class="btn btn-line" type="button" data-map-load>' . icon('pin', 'ic ic-s') . e(ui('map_show')) . '</button><small>' . e(ui('map_note')) . '</small></div></div></div></div></section>';
    return layout(ui('nav.contact'), tr($c['seo']['description'] ?? []), '/contact/', $body, ['cta' => false]);
}

function page_privacy(): string {
    $c = page_data('privacy-policy');
    $body = '<section class="phead"><div class="wrap">' . crumbs([[ui('privacy'), null]]) . '<h1 class="h1">' . e(tr($c['head']['title'] ?? []) ?: ui('privacy')) . '</h1></div></section><section class="sec sec-tight"><div class="wrap prose prose-narrow">' . rich(tr($c['body']['text'] ?? [])) . '</div></section>';
    return layout(ui('privacy'), tr($c['seo']['description'] ?? []), '/privacy-policy/', $body);
}

function page_404(): string {
    $body = '<section class="phead nf"><div class="wrap nf-in"><div>' . lottie('rf_switched_off', '', 'lt-off', icon('bolt', 'ic ic-xl')) . '</div><div><p class="k">404</p><h1 class="h1">' . e(ui('nf.title')) . '</h1><p class="lead-s">' . e(ui('nf.text')) . '</p><div class="hero-act"><a class="btn btn-dark" href="' . e(url('/')) . '">' . e(ui('nf.home')) . '</a><a class="btn btn-line" href="' . e(url('/product-profiles/')) . '">' . e(ui('nav.profiles')) . '</a></div></div></section>';
    return layout('404', ui('nf.text'), '/', $body, ['noindex' => true]);
}

/* 2.3 · search index for the command palette (per language, small, cached by the browser for an hour) */
function search_json(): string {
    $o = []; $lightName = fn($k) => ui('light.' . $k);
    foreach (items('profiles') as $sl => $p) {
        $o[] = ['k' => 'profile', 't' => tr($p['title']), 's' => tr($p['subtitle'] ?? []), 'u' => url('/' . $sl . '/'), 'i' => media_src($p['cover'] ?? null, 400) ?: PROFILE_LOGO,
                'x' => trim(($p['light'] ?? '') . ' ' . $lightName($p['light'] ?? '') . ' ' . ($p['depth'] ?? '') . ' ' . ($p['group'] === 'lightbox' ? ui('lightboxes') : ui('box_letters')) . ' ' . tr($p['title'], 'en')), 'l' => $p['light'] ?? '', 'ln' => $lightName($p['light'] ?? ''), 'g' => $p['group'] ?? '', 'd' => mm((string)($p['depth'] ?? '')), 'z' => mm((string)($p['size'] ?? '')), 'slug' => $sl,
                'cd' => (bool)($p['custom_depth'] ?? true), 'sp' => array_values(array_map(fn($x) => [tr($x['label'] ?? []), tr($x['value'] ?? [])], array_filter($p['specs'] ?? [], fn($x) => tr($x['label'] ?? []) !== '')))];
    }
    foreach (items('stories') as $sl => $st) $o[] = ['k' => 'story', 't' => tr($st['title']), 's' => tr($st['kicker'] ?? []), 'u' => url('/' . $sl . '/'), 'i' => media_src($st['cover'] ?? null, 400), 'x' => tr($st['title'], 'en')];
    foreach ([['/', ui('home'), 'factory'], ['/product-profiles/', ui('nav.profiles'), 'box-letter'], ['/projects/', ui('nav.projects'), 'award'], ['/signage-research/', ui('nav.research'), 'lab'], ['/led-glass-neon/', 'LED Glass Neon™', 'neon'], ['/lumisign-control/', 'LumiSign Control™', 'controller'], ['/contact/', ui('nav.contact'), 'phone'], ['/privacy-policy/', ui('privacy'), 'shield']] as [$u, $t, $ic])
        $o[] = ['k' => 'page', 't' => $t, 'u' => url($u), 'svg' => icon($ic, 'ic ic-s')];
    $o[] = ['k' => 'action', 't' => ui('cta.quote'), 'u' => url('/contact/') . '#quote', 'svg' => icon('send', 'ic ic-s')];
    foreach (['light' => 'sun', 'dark' => 'moon', 'auto' => 'auto'] as $k => $ic) $o[] = ['k' => 'action', 't' => ui('theme.label') . ': ' . ui('theme.' . $k), 'theme' => $k, 'svg' => icon($ic, 'ic ic-s')];
    foreach (langs() as $x) if ($x !== lang()) $o[] = ['k' => 'action', 't' => LANG_NAMES[$x] . ' · ' . strtoupper($x), 'lang' => $x, 'svg' => icon('globe', 'ic ic-s')];
    return json_encode($o, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

function sitemap_xml(): string {
    $paths = array_values(PAGE_PATHS);
    foreach (items('profiles') as $p) $paths[] = '/' . $p['slug'] . '/';
    foreach (items('stories') as $s) $paths[] = '/' . $s['slug'] . '/';
    $o = '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">' . "\n";
    foreach ($paths as $p) foreach (langs() as $l) {
        $o .= '<url><loc>' . e(abs_url($p, $l)) . '</loc>';
        foreach (langs() as $x) $o .= '<xhtml:link rel="alternate" hreflang="' . $x . '" href="' . e(abs_url($p, $x)) . '"/>';
        $o .= "</url>\n";
    }
    return $o . '</urlset>';
}

/* ---------------- LumiSign Control Led Node Rev E • 1.0.0-rev-e.1 + R10 ---------------- */
const LG_PWM_OK = ['solid', 'breathe', 'reveal', 'strobe', 'aurora', 'staticpulse', 'candle', 'heartbeat', 'lightning'];   // firmware: pwm_recommended
function lg_inquiry(): string {
    $model = $_GET['lg_model'] ?? '';
    $qty = $_GET['lg_qty'] ?? '';
    if (!is_string($model) || !is_string($qty) || !preg_match('/^[1-9][0-9]{0,5}$/D', $qty)) return '';
    $models = ['compact' => 'Led Node Rev E', 'remote' => 'R10 A2', 'pair' => 'Led Node Rev E + R10 A2', 'mini' => 'Led Node Mini M1B Rev B2 + R2', 'm1' => 'Led Node Mini M1B Rev B2', 'r2' => 'R2'];
    if (!isset($models[$model])) return '';
    return 'LumiSign Control · ' . $models[$model] . ' × ' . $qty . "\n";
}

function page_lumisign_control(): string {
    $c = page_data('lumisign-control'); $h = $c['head'] ?? []; $sy = $c['system'] ?? []; $n = $c['node'] ?? []; $lb = $c['lab'] ?? []; $sh = $c['show'] ?? []; $su = $c['setup'] ?? []; $lo = $c['local'] ?? []; $ct = $c['cta'] ?? [];
    $GLOBALS['NAV_CUR'] = '/lumisign-control/';
    $st = ''; foreach ($c['stats']['items'] ?? [] as $x) $st .= '<li><b>' . e($x['value'] ?? '') . '</b><span>' . e(tr($x['label'] ?? [])) . '</span></li>';
    $flow = ''; foreach (array_values($sy['items'] ?? []) as $i => $x) $flow .= '<li class="lg-step" style="--i:' . $i . '"><div class="lt lg-illustration" aria-hidden="true" data-lg-art="step" data-lottie="/assets/lottie/lg_' . (['sign','compact','browser','network'][$i] ?? 'sign') . '.json">' . icon($x['icon'] ?? 'spark', 'ic ic-l') . '</div><span class="lg-step-n" aria-hidden="true">' . sprintf('%02d', $i + 1) . '</span><h3 class="h4">' . e(tr($x['title'] ?? [])) . '</h3><p>' . inline(tr($x['text'] ?? [])) . '</p></li>';
    $specs = ''; foreach ($n['specs'] ?? [] as $x) $specs .= '<div><dt>' . e(tr($x['label'] ?? [])) . '</dt><dd>' . e(tr($x['value'] ?? [])) . '</dd></div>';
    $cards = fn(array $items) => implode('', array_map(fn($x) => '<li class="lg-card">' . icon($x['icon'] ?? 'spark', 'ic ic-l ic-draw') . '<h3 class="h4">' . e(tr($x['title'] ?? [])) . '</h3><p>' . inline(tr($x['text'] ?? [])) . '</p></li>', $items));
    $steps = ''; foreach (array_values($su['items'] ?? []) as $i => $x) $steps .= '<li><span class="lg-num" aria-hidden="true">' . ($i + 1) . '</span><div><h3 class="h4">' . e(tr($x['title'] ?? [])) . '</h3><p>' . inline(tr($x['text'] ?? [])) . '</p></div></li>';
    // effect lab: names from the admin, behaviour from the firmware
    $fx = []; $chips = '';
    foreach (array_values($lb['effects'] ?? []) as $i => $x) {
        $id = (string)($x['id'] ?? ''); if ($id === '') continue;
        $fx[] = ['id' => $id, 'n' => tr($x['name'] ?? []), 't' => tr($x['text'] ?? []), 'pwm' => in_array($id, LG_PWM_OK, true)];
        $chips .= '<button type="button" class="lg-fx" data-fx="' . e($id) . '" aria-pressed="' . ($id === 'gradient' ? 'true' : 'false') . '">' . e(tr($x['name'] ?? [])) . (in_array($id, LG_PWM_OK, true) ? '<i class="lg-pwm" aria-hidden="true"></i>' : '') . '</button>';
    }
    $pn = array_map('trim', explode(',', tr($lb['palette_names'] ?? []))); $pe = array_map('trim', explode(',', tr($lb['palette_names'] ?? [], 'en')));
    $pals = ''; for ($i = 0; $i < 14; $i++) $pals .= '<button type="button" class="lg-pal lg-pal-' . $i . '" data-pal="' . $i . '" aria-pressed="' . ($i === 6 ? 'true' : 'false') . '"><span class="lg-sw" aria-hidden="true"></span>' . e(($pn[$i] ?? '') ?: (($pe[$i] ?? '') ?: '#' . $i)) . '</button>';
    $cfg = json_encode(['fx' => $fx, 'yes' => tr($lb['l_pwm_yes'] ?? []), 'no' => tr($lb['l_pwm_no'] ?? []), 'strips' => tr($lb['l_strips'] ?? []), 'dimmers' => tr($lb['l_dimmers'] ?? [])], JSON_UNESCAPED_UNICODE);
    $rail = static fn($key,$buttons) => '<fieldset class="lg-rail"><legend>' . e(tr($lb[$key] ?? [])) . '</legend>'
        . '<button type="button" data-shift="-1" aria-label="← ' . e(tr($lb[$key] ?? [])) . '">‹</button><div tabindex="0" role="group" aria-label="' . e(tr($lb[$key] ?? [])) . '">' . $buttons . '</div>'
        . '<button type="button" data-shift="1" aria-label="' . e(tr($lb[$key] ?? [])) . ' →">›</button></fieldset>';
    $lab = '<div class="lg-lab"><div class="lg-lab-title"><strong>' . e(tr($lb['kicker'] ?? [])) . '</strong><span data-lg-name></span>'
        . '<label class="lg-speed">' . e(tr($lb['l_speed'] ?? [])) . '<input type="range" min="0" max="100" value="50" data-lg-speed></label></div>'
        . $rail('l_effect',$chips) . $rail('l_palette',$pals)
        . '<p class="lg-explain"><span data-lg-desc></span> <span data-lg-pwm></span></p></div>';
    $mini = fn($key) => e(tr($c['mini'][$key] ?? []));
    $p = $c['products'] ?? [];
    $label = fn($key) => e(tr($p[$key] ?? []));
    $hero = '/assets/lumisign-control/';
    $viewer = static function(string $model, string $alt, string $suffix = '') use ($label, $hero): string {
        $id = $model === 'Compact' ? 'RevE' : $model;
        $name = ['RevE' => 'Led Node Rev E', 'M1B' => 'Led Node Mini M1B Rev B2', 'R10' => 'R10 A2'][$id] ?? $id;
        $paths = [
            'resetView' => 'M4 10a8 8 0 1 1 1.5 7M4 4v6h6',
            'enlarge' => 'M4 9V4h5M15 4h5v5M4 15v5h5M15 20h5v-5',
            'closeView' => 'M5 5l14 14M5 19 19 5',
        ];
        $tool = static fn(string $k) => '<button type="button" class="lg-tool" data-tool="' . $k . '" aria-label="' . $label($k) . '" title="' . $label($k) . '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' . $paths[$k] . '"/></svg></button>';
        return '<div class="lg-device" id="' . strtolower($model) . '-3d' . $suffix . '" data-model="' . $id . '"><div class="lg-studio" role="group" aria-label="' . $name . ' 3D">'
            . '<div class="lg-turntable"><img loading="lazy" width="1760" height="1760" src="' . $hero . $model . '.webp?v=rf27b1" alt="' . e($alt) . '">'
            . '<canvas class="lg-orbit" tabindex="0" aria-label="' . $name . ' · ' . $label('rotate') . '"></canvas></div>'
            . '<div class="lg-tools"><span>3D &nbsp; / &nbsp; ' . $name . '</span>' . $tool('resetView') . $tool('enlarge') . $tool('closeView') . '</div>'
            . '<div class="lg-tray"><span class="lg-drag"><span aria-hidden="true">↔</span> ' . $label('drag') . '</span>'
            . '<button type="button" data-tool="split" aria-pressed="false" data-open="' . $label('openCase') . '" data-close="' . $label('closeCase') . '">'
            . '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="round" aria-hidden="true"><path d="M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/></svg><span>' . $label('openCase') . '</span></button>'
            . '<input type="range" min="0" max="100" value="0" aria-label="' . $label('gap') . '"></div></div></div>';
    };
    $store = fn($key) => e(tr($c['storefront'][$key] ?? []));
    $keys = $ports = $pins = '';
    // R10 uses the printed PWM key names in the same order as Led Node P1–P5.
    $outputs = ['A1','A2','A3','A4','A5','P1','P2','P3','P4','P5'];
    $remoteKeys = ['A1','A2','A3','A4','A5','R','G','B','WW','CW'];
    foreach ($outputs as $i => $port) {
        if ($i % 5 === 0) $keys .= '<span>' . ($i ? 'PWM' : 'RGB') . '</span>';
        $keys .= '<button type="button" data-channel="' . $i . '" aria-label="' . $remoteKeys[$i] . ' · ' . $store($port) . '" aria-pressed="' . ($i === 5 ? 'true' : 'false') . '">' . $remoteKeys[$i] . '</button>';
    }
    foreach ([5,6,7,8,9,0,1,2,3,4] as $i) {
        $port = $outputs[$i];
        $name = $store($port);
        $route = $i < 5 ? $port : $remoteKeys[$i] . ' → ' . $port;
        $pins .= '<button type="button" data-pin="' . $i . '" title="' . $name . '" aria-label="' . $store('toggle') . ' · ' . $port . ' · ' . $name . '">' . $port . '</button>';
        if ($i % 5 === 0) $ports .= '<div class="lg-bank"><strong>' . ($i ? 'PWM · ' . $store('dims') : 'RGB · ' . $store('pixels')) . '</strong>';
        $ports .= '<div class="lg-port"><button type="button" data-pick="' . $i . '"><b>' . $route . '</b><span>' . $name . '</span></button>'
            . '<button type="button" role="switch" aria-label="' . $port . ' · ' . $name . '" data-switch="' . $i . '"><i></i></button></div>';
        if ($i%5 === 4) $ports .= '</div>';
    }
    $panel = '<div class="lg-patch lg-compact-only"><div class="lg-actions">'
        . '<button type="button" data-map-ports aria-pressed="false">' . $store('map') . '</button>'
        . '<button type="button" data-all-lights>' . $store('on') . '</button><button type="button" data-faces>' . $store('reset') . '</button></div>'
        . '<div class="lg-banks">' . $ports . '</div><p>' . $store('hint') . '</p>'
        . '<div class="lg-display"><div class="lg-port"><button type="button" data-screen-power role="switch" aria-checked="false" aria-label="piDisplay · ' . $store('screen') . '"><i></i></button></div>'
        . '<div><strong>piDisplay</strong> · ' . $store('screen') . '<small>' . $store('source') . '</small></div>'
        . '<div class="lg-adtools"><span data-ad-index>01 / 03</span><button type="button" data-play-ads data-play="' . $store('play') . '" data-pause="' . $store('pause') . '">' . $store('play') . '</button>'
        . '<button type="button" data-next-ad>' . $store('next') . ' →</button></div></div></div>';
    $strings = [];
    foreach (['level','colour','sat','effects','trim','mute','unmute'] as $key) $strings[$key] = tr($p[$key] ?? []);
    $strings['edge'] = tr($c['mini']['edge'] ?? []);
    $strings['letters'] = tr($p['letters'] ?? []);
    $demo = '<div id="lab" tabindex="-1"><div id="try-r10" class="lg-workbench" data-lg-lab data-cfg="' . e($cfg) . '"><div class="lg-toolbar"><div class="lg-family" role="group" aria-label="' . $label('model') . '">'
        . '<button type="button" data-family="compact" aria-pressed="true">Led Node <span>+ R10</span></button>'
        . '<button type="button" data-family="mini" aria-pressed="false">Led Node Mini <span>+ R2</span></button></div>'
        . '<div class="lg-personal">'
        . '<label><span>' . $label('lettering') . '</span><input type="text" data-lettering value="The Brand" maxlength="12" autocomplete="off" spellcheck="false"></label>'
        . '<div class="lg-compact-only" role="group" aria-label="' . $label('studioScene') . '">'
        . implode('',array_map(fn($k) => '<button type="button" data-scene="' . $k . '" aria-pressed="false"><i aria-hidden="true"></i>' . $label($k) . '</button>', ['sunsetFx','iceFx','discoFx'])) . '</div>'
        . '<button type="button" data-png><span aria-hidden="true">↓</span> ' . $label('savePNG') . '</button></div></div>'
        . '<div class="lg-performance" data-panel="outputs" data-remote="' . e(json_encode($strings)) . '">'
        . '<div class="lg-switcher" role="group" aria-label="LumiSign Control"><button type="button" class="lg-compact-only" data-pane="outputs" aria-pressed="true">' . $store('outputsTab') . '</button><button type="button" data-pane="effects" aria-pressed="false">' . $store('effectsTab') . '</button><button type="button" data-pane="remote" aria-pressed="false">' . $store('remoteTab') . '</button></div>'
        . '<div class="lg-sign"><div class="lg-front"><canvas data-lg-stage width="1983" height="793" role="img" aria-label="The Brand · ' . $label('sign') . '"></canvas><div class="lg-pins" hidden>' . $pins . '<button type="button" data-pin-screen aria-label="piDisplay">piDisplay</button></div></div>'
        . '<button type="button" class="lg-enlarge" aria-label="' . $store('expandSign') . '" title="' . $store('expandSign') . '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18" aria-hidden="true"><path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/></svg></button><div class="lg-monitor"><span>' . $label('sign') . '</span><input data-front-level type="range" min="0" max="1000" aria-label="' . $label('level') . '"><output aria-live="polite"></output></div></div>' . $panel
        . '<div class="lg-desk lg-compact-only"><canvas class="lg-repeat" width="900" height="360" aria-hidden="true"></canvas><div class="lg-keys">' . $keys . '</div>' . $lab . '<div class="lg-dials">'
        . '<label><span>' . $label('level') . '</span><input type="range" min="0" max="1000" step="1" data-level></label>'
        . '<button type="button" data-mute>' . $label('mute') . '</button>'
        . '<label><span data-mode>' . $label('effects') . '</span><input type="range" data-adjust></label>'
        . '<button type="button" data-push>' . $label('colour') . '</button></div>'
        . '<div class="lg-release"><span>' . $label('hold') . '</span><button type="button" data-reset-sign>' . $label('resetSign') . '</button></div></div>'
        . '<div class="lg-desk lg-mini-only lg-r2-panel"><div class="lg-r2-keys">'
        . '<button type="button" data-r2-key="0">A1 · ' . $mini('edge') . '<b></b></button>'
        . '<button type="button" data-r2-key="1">P1 · ' . $label('letters') . '<b></b></button></div>'
        . '<label>' . $label('level') . '<input type="range" min="0" max="100" step="2" data-r2-level></label>'
        . '<button type="button" data-r2-push data-next="' . $mini('next') . '">' . $mini('next') . '</button>'
        . '<div class="lg-release"><button type="button" data-r2-off>' . $mini('off') . '</button><button type="button" data-r2-reset>' . $label('resetSign') . '</button></div></div>'
        . $viewer('R10','LumiSign Control R10 · A1–A5 / R G B WW CW') . $viewer('R2','LumiSign Control R2 · A1 / P1')
        . '</div><dialog class="lg-zoom" aria-label="' . $store('expandSign') . '"><button type="button" aria-label="' . $label('closeView') . '">×</button></dialog></div><p class="small lg-note lg-compact-only">' . inline(tr($lb['note'] ?? [])) . '</p><p class="small lg-note lg-mini-only">' . $mini('note') . '</p></div>';
    $views = ['pair' => 'LumiSign-Control', 'boards' => 'Boards', 'exploded' => 'Exploded'];
    $images = $switches = '';
    foreach ($views as $key => $asset) {
        $active = $key === 'pair';
        if ($active) {
            $images .= '<div class="lg-pair" data-lg-image="pair"><div class="lt lg-traces" data-lottie="/assets/lottie/lg_filaments.json" data-lg-art="filaments" aria-hidden="true"></div><img src="' . $hero . 'Compact.webp" alt="LumiSign Control Led Node Rev E" fetchpriority="high"><img src="' . $hero . 'R10.webp?v=rf27b1" alt="LumiSign Control R10 A2" fetchpriority="high"></div>';
        } else {
            $images .= '<img data-lg-image="' . $key . '" src="' . $hero . $asset . '.webp?v=rf27b1" alt="LumiSign Control Led Node + R10 · ' . $label($key) . '"' . ' hidden loading="lazy">';
        }
        $switches .= '<button type="button" aria-pressed="' . ($active ? 'true' : 'false') . '" data-lg-view="' . $key . '">' . $label($key) . '</button>';
    }
    $body = '<section class="lg-hero" data-lg-hero><div class="wrap lg-hero-in">' . crumbs([[ui('nav.research'), '/signage-research/'], ['LumiSign Control™', null]])
        . '<div class="lg-intro"><div class="lg-copy"><p class="k k-lit">' . e(tr($h['kicker'] ?? [])) . '</p><div class="lg-mark"><h1 class="lg-h1">' . e(tr($h['title'] ?? []) ?: 'LumiSign Control') . '</h1></div>'
        . '<p class="lg-tag">' . e(tr($h['tagline'] ?? [])) . '</p><p class="lead">' . inline(tr($h['lead'] ?? [])) . '</p>'
        . '<div class="hero-act"><a class="btn btn-light" href="#volume">' . e(tr($h['button'] ?? [])) . ' ' . icon('arrow', 'ic ic-s') . '</a><a class="btn btn-ghost-light" data-try-compact href="#lab">' . e(tr($h['button2'] ?? [])) . ' · R10</a><a class="lg-m-jump" href="#mini">Led Node Mini + R2 ↓</a></div></div>'
        . '<div class="lg-deck"><div class="lg-photos"><a class="lg-jump" href="#compact-3d"><svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M14 2 25 8v12l-11 6-11-6V8zM3 8l11 6 11-6M14 14v12M8 5l11 6"/></svg>' . $label('view3d') . '</a>' . $images . '</div><div class="lg-controls"><span>' . $label('status') . '</span><div role="group" aria-label="' . $label('status') . '">' . $switches . '</div></div></div></div></div>' . motion_btn('mo-hero') . '</section>'
        . ($st ? '<section class="stats"><div class="wrap"><ul>' . $st . '</ul></div></section>' : '')
        . '<section class="sec" id="system"><div class="wrap">' . sec_h($sy) . '<ol class="lg-flow" data-lg-flow>' . $flow . '</ol></div></section>'
        . '<section class="sec sec-dark" id="node"><div class="wrap split lg-node">' . $viewer('Compact',tr($n['figure'] ?? [])) . '<div><p class="k k-lit">' . e(tr($n['kicker'] ?? [])) . '</p><h2 class="h2">' . e(tr($n['title'] ?? [])) . '</h2><p>' . inline(tr($n['text'] ?? [])) . '</p>'
        . '<dl class="lg-specs">' . $specs . '</dl><p class="small lg-onote">' . inline(tr($n['note'] ?? [])) . '</p><a class="lg-guide" href="#setup">' . $label('guide') . ' ' . icon('arrow', 'ic ic-s') . '</a></div></div></section>'
        . '<section id="r10" class="sec sec-alt"><div class="wrap lg-handset"><div class="lg-r-head"><div><p class="k">' . $label('kicker') . '</p><h2 class="h2 lg-compact-only">' . $label('remote') . '</h2><h2 class="h2 lg-mini-only">R2</h2></div><div><h3 class="h3 lg-compact-only">' . $label('title') . '</h3><p class="lead lg-mini-only">' . $mini('gesture') . '</p><p class="lead lg-compact-only">' . $store('intro') . '</p></div></div>'
        . $demo . '<div class="lg-r-foot"><div class="lg-mini-only"><p>' . $mini('r2') . '</p><p class="lg-hardware">Led Node Mini M1B Rev B2 · A1 + P1</p></div><div class="lg-compact-only"><p>' . $label('text') . '</p><p>' . $label('gesture') . '</p><p class="lg-hardware">' . $label('details') . '</p></div><a class="btn" href="#volume">' . e(tr($h['button'] ?? [])) . ' ' . icon('arrow','ic ic-s') . '</a></div></div></section>'
        . '<section class="sec lg-mini" id="mini" aria-labelledby="mini-title"><div class="wrap"><p class="k k-lit">' . $mini('tag') . '</p><h2 class="h2" id="mini-title">' . $mini('title') . '</h2>'
        . '<div class="lg-m-row"><article><div><h3>M1B <small>Rev B2</small></h3><b>A1 + P1</b><span class="lg-size">45.6 × 81 × 21.5 mm</span><p>' . $mini('m1') . '</p></div>' . $viewer('M1B','LumiSign Control Led Node Mini M1B Rev B2') . '</article>'
        . '<article><div><h3>R2</h3><b>2″ TFT / USB-C</b><p>' . $mini('r2') . '</p></div>' . $viewer('R2','LumiSign Control R2','-inspect') . '</article></div>'
        . '<div class="lg-m-foot"><p>' . $mini('limit') . '</p><a class="lg-guide" data-try-mini href="#lab">' . $mini('docs') . ' ' . icon('arrow','ic ic-s') . '</a>'
        . '<a class="btn btn-light" data-mini-pilot href="#volume">' . $mini('ask') . ' ' . icon('arrow','ic ic-s') . '</a></div></div></section>'
        . '<section class="sec" id="show"><div class="wrap">' . sec_h($sh) . '<ul class="lg-cards">' . $cards($sh['items'] ?? []) . '</ul></div></section>'
        . '<section class="sec sec-alt" id="setup"><div class="wrap split split-top"><div>' . sec_h($su) . '</div><ol class="lg-setup">' . $steps . '</ol></div></section>'
        . '<section class="sec" id="local"><div class="wrap">' . sec_h($lo) . '<ul class="lg-cards lg-cards-4">' . $cards($lo['items'] ?? []) . '</ul></div></section>'
        . '<section class="band band-dark" id="volume"><div class="wrap lg-volume"><div><p class="k k-lit">LumiSign Control / B2B</p><h2 class="h2">' . e(tr($ct['title'] ?? [])) . '</h2><p>' . e(tr($ct['text'] ?? [])) . '</p>'
        . '<a class="lg-guide" href="#setup">' . e(tr($ct['docs'] ?? [])) . ' ' . icon('arrow', 'ic ic-s') . '</a></div>'
        . '<form class="lg-request" method="get" action="' . e(url('/contact/')) . '#quote"><input type="hidden" name="profile" value="research">'
        . '<label>' . $label('model') . '<select name="lg_model"><option value="pair">' . $label('both') . '</option><option value="compact">Led Node Rev E</option><option value="remote">R10 A2</option><option value="mini">Led Node Mini M1B Rev B2 + R2</option><option value="m1">Led Node Mini M1B Rev B2</option><option value="r2">R2</option></select></label>'
        . '<label>' . $label('units') . '<input type="number" min="1" max="999999" step="1" required name="lg_qty" value="10" inputmode="numeric"></label>'
        . '<div class="lg-presets">' . implode('',array_map(fn($q) => '<button type="button" data-lg-qty="' . $q . '" aria-pressed="' . ($q === 10 ? 'true' : 'false') . '">' . $q . '</button>', [1,10,100,1000])) . '</div>'
        . '<button type="submit" class="btn btn-light">' . e(tr($ct['button'] ?? [])) . ' ' . icon('arrow','ic ic-s') . '</button></form></div></section>';
    $v = fn($f) => @filemtime(ROOT . '/assets/' . $f) ?: 'lsstudio2';
    $css = is_file(ROOT . '/assets/css/lumisign-control.min.css') ? 'lumisign-control.min.css' : 'lumisign-control.css'; $js = is_file(ROOT . '/assets/js/lumisign-control.min.js') ? 'lumisign-control.min.js' : 'lumisign-control.js';
    return layout(tr($c['seo']['title'] ?? []) ?: 'LumiSign Control', tr($c['seo']['description'] ?? []), '/lumisign-control/', $body,
        ['css' => '<link rel="stylesheet" href="/assets/css/' . $css . '?v=' . $v('css/' . $css) . '">', 'js' => '<script src="/assets/js/' . $js . '?v=' . $v('js/' . $js) . '" defer></script>', 'body' => 'pg-lumisign-control']);
}
