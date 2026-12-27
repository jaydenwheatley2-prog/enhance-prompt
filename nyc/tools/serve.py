import http.server,functools,sys
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
H.extensions_map.update({'.js':'text/javascript','.webp':'image/webp','.bin':'application/octet-stream'})
http.server.ThreadingHTTPServer(('127.0.0.1',8099),functools.partial(H,directory=sys.argv[1] if len(sys.argv)>1 else 'web')).serve_forever()
