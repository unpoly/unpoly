const u = up.util
const $ = jQuery

window.AgentDetector = (function() {

  const match = (regexp) => navigator.userAgent.match(regexp)

  const isIE = () => match(/\bTrident\b/)

  const isLegacyEdge = () => match(/\bEdge\b/)

  const isSafari = () => match(/\bSafari\b/) && !match(/\bChrome\b/)

  const isFirefox = () => match(/\bFirefox\b/)

  // Whether this is Chrome (or another Chromium browser) with a major version below the given one.
  const isChromeBefore = function(majorVersion) {
    const version = match(/Chrome\/(\d+)/)?.[1]
    return !!version && (Number(version) < majorVersion)
  }

  return {
    isIE,
    isLegacyEdge,
    isSafari,
    isFirefox,
    isChromeBefore,
  }
})()
