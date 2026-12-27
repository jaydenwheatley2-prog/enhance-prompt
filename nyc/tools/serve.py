# python3 tools/serve.py: the map at http://127.0.0.1:8099
import os,subprocess
subprocess.run(['node','-e','require(process.argv[1]).serve(8099)',os.path.join(os.path.dirname(os.path.abspath(__file__)),'lib.js')])
