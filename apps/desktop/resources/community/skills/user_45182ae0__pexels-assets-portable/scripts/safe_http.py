"""Narrow URL policies and redirect-safe urllib openers. No credentials in errors."""
import urllib.request
import urllib.error
from urllib.parse import urlsplit, urljoin

API_HOSTS=frozenset({'api.pexels.com'})
MEDIA_HOSTS=frozenset({'images.pexels.com','videos.pexels.com'})
ATTRIBUTION_HOSTS=frozenset({'www.pexels.com'})


def validate_url(url,hosts):
    try:
        if not isinstance(url,str) or not url or any(ord(c)<=32 or ord(c)==127 for c in url) or '\\' in url:
            raise ValueError()
        parsed=urlsplit(url)
        if (parsed.scheme!='https' or parsed.hostname not in hosts or parsed.port not in (None,443)
            or parsed.username is not None or parsed.password is not None or parsed.fragment):
            raise ValueError()
        return url
    except (ValueError,TypeError):
        raise ValueError('Blocked URL: HTTPS and an approved exact host are required') from None


class NoAPIRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        # No API redirect is followed, even within the same origin.
        return None


def api_open(request,timeout=25):
    validate_url(request.full_url,API_HOSTS)
    return urllib.request.build_opener(NoAPIRedirect()).open(request,timeout=timeout)


def media_open(url,timeout=60):
    current=validate_url(url,MEDIA_HOSTS)
    opener=urllib.request.build_opener(NoAPIRedirect())
    for hop in range(6):
        # Fresh requests are constructed for every validated hop; never forward headers.
        request=urllib.request.Request(current,headers={'User-Agent':'PexelsAssets/1.1'})
        try:
            result=opener.open(request,timeout=timeout)
            try:validate_url(result.geturl(),MEDIA_HOSTS)
            except ValueError:
                result.close();raise
            return result
        except urllib.error.HTTPError as error:
            if error.code not in (301,302,303,307,308):
                error.close()
                raise ValueError('Media request failed') from None
            location=error.headers.get('Location')
            error.close()
            if not location or hop==5:
                raise ValueError('Media redirect missing or limit exceeded') from None
            current=validate_url(urljoin(current,location),MEDIA_HOSTS)
    raise ValueError('Media redirect limit exceeded')


def attribution_link(url):
    try:return validate_url(url,ATTRIBUTION_HOSTS)
    except ValueError:return ''


def redact(value,secret):
    if isinstance(value,str):return value.replace(secret,'[REDACTED]') if secret else value
    if isinstance(value,list):return [redact(v,secret) for v in value]
    if isinstance(value,dict):return {redact(k,secret):redact(v,secret) for k,v in value.items()}
    return value
