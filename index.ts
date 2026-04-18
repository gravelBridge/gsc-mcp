import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { getClients } from "./gsc.ts";

const server = new McpServer({
  name: "gsc",
  version: "0.1.0",
});

type ToolResult = {
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
};

function ok(data: unknown): ToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
  };
}

async function run<T>(fn: () => Promise<T>): Promise<ToolResult> {
  try {
    return ok(await fn());
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      content: [{ type: "text", text: `Error: ${message}` }],
      isError: true,
    };
  }
}

const siteUrlDesc =
  "Full property URL as shown in Search Console (e.g. 'https://example.com/' for URL-prefix properties, or 'sc-domain:example.com' for domain properties).";

server.registerTool(
  "list_sites",
  {
    title: "List Search Console sites",
    description: "List all Search Console properties the authenticated user has access to.",
    inputSchema: {},
  },
  async () =>
    run(async () => {
      const { webmasters } = getClients();
      const res = await webmasters.sites.list();
      return res.data;
    }),
);

server.registerTool(
  "query_search_analytics",
  {
    title: "Query Search Analytics",
    description:
      "Query Search Console performance data (clicks, impressions, CTR, position) for a site over a date range, optionally grouped by dimensions like query, page, country, device, date, or searchAppearance.",
    inputSchema: {
      siteUrl: z.string().describe(siteUrlDesc),
      startDate: z.string().describe("Inclusive start date, YYYY-MM-DD (PT time zone)."),
      endDate: z.string().describe("Inclusive end date, YYYY-MM-DD (PT time zone)."),
      dimensions: z
        .array(z.enum(["query", "page", "country", "device", "date", "searchAppearance", "hour"]))
        .optional()
        .describe("Dimensions to group by. Default: ['query']."),
      rowLimit: z
        .number()
        .int()
        .min(1)
        .max(25000)
        .optional()
        .describe("Max rows to return. Default 1000, max 25000."),
      startRow: z.number().int().min(0).optional().describe("Pagination offset. Default 0."),
      searchType: z
        .enum(["web", "image", "video", "news", "discover", "googleNews"])
        .optional()
        .describe("Search type (a.k.a. 'type'). Default 'web'."),
      dataState: z
        .enum(["final", "all"])
        .optional()
        .describe("'final' excludes fresh data; 'all' includes it. Default 'final'."),
      aggregationType: z
        .enum(["auto", "byPage", "byProperty", "byNewsShowcasePanel"])
        .optional(),
      dimensionFilterGroups: z
        .array(
          z.object({
            groupType: z.enum(["and"]).optional(),
            filters: z.array(
              z.object({
                dimension: z.enum([
                  "query",
                  "page",
                  "country",
                  "device",
                  "searchAppearance",
                ]),
                operator: z
                  .enum([
                    "contains",
                    "equals",
                    "notContains",
                    "notEquals",
                    "includingRegex",
                    "excludingRegex",
                  ])
                  .optional(),
                expression: z.string(),
              }),
            ),
          }),
        )
        .optional()
        .describe("Filter groups. All groups are ANDed; filters within a group follow groupType."),
    },
  },
  async (args) =>
    run(async () => {
      const { webmasters } = getClients();
      const {
        siteUrl,
        startDate,
        endDate,
        dimensions,
        rowLimit,
        startRow,
        searchType,
        dataState,
        aggregationType,
        dimensionFilterGroups,
      } = args;
      const res = await webmasters.searchanalytics.query({
        siteUrl,
        requestBody: {
          startDate,
          endDate,
          dimensions: dimensions ?? ["query"],
          rowLimit: rowLimit ?? 1000,
          startRow: startRow ?? 0,
          ...(searchType ? { type: searchType } : {}),
          ...(dataState ? { dataState } : {}),
          ...(aggregationType ? { aggregationType } : {}),
          ...(dimensionFilterGroups ? { dimensionFilterGroups } : {}),
        },
      });
      return res.data;
    }),
);

server.registerTool(
  "list_sitemaps",
  {
    title: "List sitemaps",
    description: "List sitemaps submitted for a Search Console property.",
    inputSchema: {
      siteUrl: z.string().describe(siteUrlDesc),
      sitemapIndex: z
        .string()
        .optional()
        .describe("If given, list sitemaps contained in this sitemap index URL."),
    },
  },
  async ({ siteUrl, sitemapIndex }) =>
    run(async () => {
      const { webmasters } = getClients();
      const res = await webmasters.sitemaps.list({ siteUrl, sitemapIndex });
      return res.data;
    }),
);

server.registerTool(
  "get_sitemap",
  {
    title: "Get sitemap",
    description: "Get details for a single submitted sitemap.",
    inputSchema: {
      siteUrl: z.string().describe(siteUrlDesc),
      feedpath: z.string().describe("Full URL of the sitemap, e.g. https://example.com/sitemap.xml"),
    },
  },
  async ({ siteUrl, feedpath }) =>
    run(async () => {
      const { webmasters } = getClients();
      const res = await webmasters.sitemaps.get({ siteUrl, feedpath });
      return res.data;
    }),
);

server.registerTool(
  "submit_sitemap",
  {
    title: "Submit sitemap",
    description: "Submit a sitemap URL to Search Console for the given site.",
    inputSchema: {
      siteUrl: z.string().describe(siteUrlDesc),
      feedpath: z.string().describe("Full URL of the sitemap to submit."),
    },
  },
  async ({ siteUrl, feedpath }) =>
    run(async () => {
      const { webmasters } = getClients();
      await webmasters.sitemaps.submit({ siteUrl, feedpath });
      return { submitted: feedpath };
    }),
);

server.registerTool(
  "delete_sitemap",
  {
    title: "Delete sitemap",
    description: "Remove a submitted sitemap from Search Console.",
    inputSchema: {
      siteUrl: z.string().describe(siteUrlDesc),
      feedpath: z.string().describe("Full URL of the sitemap to delete."),
    },
  },
  async ({ siteUrl, feedpath }) =>
    run(async () => {
      const { webmasters } = getClients();
      await webmasters.sitemaps.delete({ siteUrl, feedpath });
      return { deleted: feedpath };
    }),
);

server.registerTool(
  "inspect_url",
  {
    title: "Inspect URL",
    description:
      "Run the URL Inspection API on a single URL to see index status, mobile usability, rich results, and more.",
    inputSchema: {
      siteUrl: z.string().describe(siteUrlDesc),
      inspectionUrl: z.string().describe("The fully-qualified URL to inspect."),
      languageCode: z
        .string()
        .optional()
        .describe("BCP-47 language code for localized inspection results (e.g. 'en-US')."),
    },
  },
  async ({ siteUrl, inspectionUrl, languageCode }) =>
    run(async () => {
      const { searchconsole } = getClients();
      const res = await searchconsole.urlInspection.index.inspect({
        requestBody: {
          siteUrl,
          inspectionUrl,
          ...(languageCode ? { languageCode } : {}),
        },
      });
      return res.data;
    }),
);

const transport = new StdioServerTransport();
await server.connect(transport);
