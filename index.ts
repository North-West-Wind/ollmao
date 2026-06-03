let lastSuccess = 0, port = 3000;
const endpoints: string[] = [];

const argv = Bun.argv.slice(2);
for (let ii = 0; ii < argv.length; ii++) {
	const arg = argv[ii]!;
	if (arg == "-p" || arg == "--port") {
		port = parseInt(argv[ii + 1] || "NaN");
		if (isNaN(port))
			throw new Error("Invalid port " + argv[ii + 1]);
		console.log("Parsed port: " + port);
		ii++;
	} else {
		endpoints.push(arg);
		console.log("Added endpoint: " + arg);
	}
}

const server = Bun.serve({
  port,
  async fetch(req) {
    const url = new URL(req.url);
    const path = url.pathname + url.search;
		const body = await req.arrayBuffer();
		let lastRes = new Response("No endpoints", { status: 501 });
    
    // Try each endpoint
		for (let ii = 0; ii < endpoints.length; ii++) {
			const endpoint = endpoints[lastSuccess];
      try {
        const targetUrl = endpoint + path;
        console.log(`Trying: ${targetUrl}`);
        
        // Forward the request as-is
        lastRes = await fetch(targetUrl, {
          method: req.method,
          headers: req.headers,
          body,
        });
        
        if (lastRes.ok) {
          console.log(`Success from: ${endpoint}`);
					return new Response(lastRes.body, {
						status: lastRes.status,
						headers: lastRes.headers
					});
        } else {
					console.log(`Not OK: ${endpoint}`);
				}
      } catch (err) {
        console.log(`Failed: ${endpoint}`);
				console.error(err);
      }
			lastSuccess = (lastSuccess + 1) % endpoints.length;
		}
    
    return lastRes;
  },
});

console.log(`Proxy running on ${server.hostname || "127.0.0.1"}:${server.port}`);