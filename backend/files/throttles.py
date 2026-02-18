"""
Rate limit throttles for the files API.
"""
from rest_framework.throttling import SimpleRateThrottle


class WriteRateThrottle(SimpleRateThrottle):
    """
    Throttle write operations (POST, PUT, PATCH, DELETE) more strictly.
    Used together with AnonRateThrottle so reads and writes have separate limits.
    """
    scope = 'writes'

    def get_cache_key(self, request, view):
        if request.method not in ('POST', 'PUT', 'PATCH', 'DELETE'):
            return None
        return self.cache_format % {
            'scope': self.scope,
            'ident': self.get_ident(request),
        }
