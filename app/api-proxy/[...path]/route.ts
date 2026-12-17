import { NextRequest } from "next/server";

const BACKEND_URL =
  process.env.BACKEND_API_URL || "http://localhost:8083";

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

async function proxyRequest(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { path } = await context.params;

    const targetUrl = new URL(
      "/" + path.map(encodeURIComponent).join("/"),
      BACKEND_URL
    );

    targetUrl.search = request.nextUrl.search;

    const headers = new Headers(request.headers);

    headers.delete("host");
    headers.delete("origin");
    headers.delete("referer");
    headers.delete("connection");
    headers.delete("content-length");

    const response = await fetch(targetUrl, {
      method: request.method,
      headers,
      body:
        request.method === "GET" || request.method === "HEAD"
          ? undefined
          : await request.arrayBuffer(),
      cache: "no-store",
      redirect: "manual",
    });

    const responseHeaders = new Headers(response.headers);
    responseHeaders.delete("transfer-encoding");
    responseHeaders.delete("connection");

    return new Response(response.body, {
      status: response.status,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error("API Proxy Error:", error);

    return Response.json(
      { message: "Unable to connect to backend" },
      { status: 502 }
    );
  }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;