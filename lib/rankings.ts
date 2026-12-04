export type RankItem = {
  rank: number;
  name: string;
  score: number;
  scoreSuffix?: string;
  votes?: number;
  logo?: string;
  vendor?: string;
};

export type RankBoard = {
  key: "models" | "languages" | "databases";
  label: string;
  subtitle: string;
  source: {
    name: string;
    url: string;
    metric: string;
    capturedAt: string;
    official: boolean;
    note?: string;
  };
  items: readonly RankItem[];
};

export const RANK_BOARDS = [
  {
    key: "models",
    label: "大模型",
    subtitle: "LMArena Elo 前 30 名",
    source: {
      name: "Prompeteer（整理自 LMArena via Hugging Face）",
      url: "https://prompeteer.ai/leaderboard",
      metric: "Elo",
      capturedAt: "2026-11-28",
      official: false,
      note: "第三方整理的 Elo 快照，非 LMArena 官方页面，与官方 Task Outcome Index 不是同一指标。",
    },
    items: [
      { rank: 1, votes: 4255, name: "Gemini 4 Carbon (High)", logo: "/logos/gemini.svg", vendor: "Google", score: 1538.87 },
      { rank: 2, votes: 28856, name: "Gemini 4 Argon (High)", logo: "/logos/gemini.svg", vendor: "Google", score: 1527.67 },
      { rank: 3, votes: 5611, name: "Gemini 4 Neon (High)", logo: "/logos/gemini.svg", vendor: "Google", score: 1522.89 },
      { rank: 4, votes: 18959, name: "Claude Opus 5.5 (High)", logo: "/logos/claude.svg", vendor: "Anthropic", score: 1514.12 },
      { rank: 5, votes: 22920, name: "Claude Fable 5.1 (Max)", logo: "/logos/claude.svg", vendor: "Anthropic", score: 1511.77 },
      { rank: 6, votes: 35495, name: "Claude Opus 5 (Max)", logo: "/logos/claude.svg", vendor: "Anthropic", score: 1506.18 },
      { rank: 7, votes: 17102, name: "Muse Wonder (Max)", logo: "/logos/meta-ai.svg", vendor: "Meta", score: 1503.66 },
      { rank: 8, votes: 73350, name: "Claude Opus 5 (High)", logo: "/logos/claude.svg", vendor: "Anthropic", score: 1502.19 },
      { rank: 9, votes: 4737, name: "Gemini 4 Hydrogen (High)", logo: "/logos/gemini.svg", vendor: "Google", score: 1502.15 },
      { rank: 10, votes: 84109, name: "Claude Opus 4.6 (High)", logo: "/logos/claude.svg", vendor: "Anthropic", score: 1501.53 },
      { rank: 11, votes: 76031, name: "Gemini 3.8 Flash (High)", logo: "/logos/gemini.svg", vendor: "Google", score: 1500.88 },
      { rank: 12, votes: 88895, name: "Claude Opus 4.6", logo: "/logos/claude.svg", vendor: "Anthropic", score: 1496.79 },
      { rank: 13, votes: 31093, name: "Muse Spark 1.3 (Max)", logo: "/logos/meta-ai.svg", vendor: "Muse", score: 1492.9 },
      { rank: 14, votes: 4047, name: "MiMo-V2.6-Pro", logo: "/logos/xiaomi.svg", vendor: "Xiaomi", score: 1492.87 },
      { rank: 15, votes: 45277, name: "Claude Fable 5 (High)", logo: "/logos/claude.svg", vendor: "Anthropic", score: 1491.76 },
      { rank: 16, votes: 64030, name: "Claude Opus 4.7 (High)", logo: "/logos/claude.svg", vendor: "Anthropic", score: 1489.83 },
      { rank: 17, votes: 33059, name: "Gemini 3.7 Flash (High)", logo: "/logos/gemini.svg", vendor: "Google", score: 1489.14 },
      { rank: 18, votes: 41147, name: "Qwen3.8-Max", logo: "/logos/qwen.svg", vendor: "Qwen", score: 1484.91 },
      { rank: 19, votes: 18973, name: "Muse Spark 1.2 (xHigh)", logo: "/logos/meta-ai.svg", vendor: "Muse", score: 1483.52 },
      { rank: 20, votes: 65114, name: "Claude Opus 4.7", logo: "/logos/claude.svg", vendor: "Anthropic", score: 1483.37 },
      { rank: 21, votes: 47406, name: "Gemini 3.5 Flash (High)", logo: "/logos/gemini.svg", vendor: "Google", score: 1482.81 },
      { rank: 22, votes: 131773, name: "Gemini 3.1 Pro Preview", logo: "/logos/gemini.svg", vendor: "Google", score: 1480.01 },
      { rank: 23, votes: 41794, name: "Gemini 3 Pro", logo: "/logos/gemini.svg", vendor: "Google", score: 1479.73 },
      { rank: 24, votes: 35239, name: "Gemini 3.6 Flash (High)", logo: "/logos/gemini.svg", vendor: "Google", score: 1479.3 },
      { rank: 25, votes: 45294, name: "Muse Spark 1.1", logo: "/logos/meta-ai.svg", vendor: "Muse", score: 1479.18 },
      { rank: 26, votes: 46115, name: "Gemini 3.5 Flash (Medium)", logo: "/logos/gemini.svg", vendor: "Google", score: 1477.72 },
      { rank: 27, votes: 5842, name: "Claude Fable 5.2 (Max)", logo: "/logos/claude.svg", vendor: "Anthropic", score: 1477.22 },
      { rank: 28, votes: 45111, name: "Kimi K3 (Max)", logo: "/logos/kimi.svg", vendor: "Moonshot AI", score: 1474.78 },
      { rank: 29, votes: 3888, name: "Qwen3.7-Max-Preview", logo: "/logos/qwen.svg", vendor: "Qwen", score: 1474.75 },
      { rank: 30, votes: 35486, name: "GLM-5.3 (Max)", logo: "/logos/qwen.svg", vendor: "Z.ai", score: 1474.57 },
    ],
  },
  {
    key: "languages",
    label: "编程语言",
    subtitle: "TIOBE Index 2026 年 11 月 ratings 前 30 名",
    source: {
      name: "TIOBE Index",
      url: "https://www.tiobe.com/tiobe-index/",
      metric: "Ratings",
      capturedAt: "2026-11-28",
      official: true,
    },
    items: [
      { rank: 1, logo: "/logos/python.svg", name: "Python", score: 20.86, scoreSuffix: "%" },
      { rank: 2, logo: "/logos/c.svg", name: "C", score: 11.48, scoreSuffix: "%" },
      { rank: 3, logo: "/logos/java.svg", name: "Java", score: 8.89, scoreSuffix: "%" },
      { rank: 4, logo: "/logos/cplusplus.svg", name: "C++", score: 8.35, scoreSuffix: "%" },
      { rank: 5, logo: "/logos/csharp.svg", name: "C#", score: 3.39, scoreSuffix: "%" },
      { rank: 6, logo: "/logos/javascript.svg", name: "JavaScript", score: 2.42, scoreSuffix: "%" },
      { rank: 7, logo: "/logos/r.svg", name: "R", score: 2.27, scoreSuffix: "%" },
      { rank: 8, logo: "/logos/sql.svg", name: "SQL", score: 1.91, scoreSuffix: "%" },
      { rank: 9, logo: "/logos/visual-basic.svg", name: "Visual Basic", score: 1.88, scoreSuffix: "%" },
      { rank: 10, logo: "/logos/go.svg", name: "Go", score: 1.69, scoreSuffix: "%" },
      { rank: 11, logo: "/logos/rust.svg", name: "Rust", score: 1.63, scoreSuffix: "%" },
      { rank: 12, logo: "/logos/php.svg", name: "PHP", score: 1.58, scoreSuffix: "%" },
      { rank: 13, logo: "/logos/fortran.svg", name: "Fortran", score: 1.21, scoreSuffix: "%" },
      { rank: 14, logo: "/logos/scratch.svg", name: "Scratch", score: 1.15, scoreSuffix: "%" },
      { rank: 15, logo: "/logos/perl.svg", name: "Perl", score: 1.14, scoreSuffix: "%" },
      { rank: 16, logo: "/logos/matlab.svg", name: "MATLAB", score: 1.08, scoreSuffix: "%" },
      { rank: 17, logo: "/logos/assembly.svg", name: "Assembly language", score: 0.92, scoreSuffix: "%" },
      { rank: 18, logo: "/logos/swift.svg", name: "Swift", score: 0.89, scoreSuffix: "%" },
      { rank: 19, logo: "/logos/delphi.svg", name: "Delphi/Object Pascal", score: 0.78, scoreSuffix: "%" },
      { rank: 20, logo: "/logos/dart.svg", name: "Dart", score: 0.74, scoreSuffix: "%" },
      { rank: 21, logo: "/logos/visual-basic.svg", name: "VBScript", score: 0.71, scoreSuffix: "%" },
      { rank: 22, logo: "/logos/visual-basic.svg", name: "Classic Visual Basic", score: 0.69, scoreSuffix: "%" },
      { rank: 23, logo: "/logos/julia.svg", name: "Julia", score: 0.68, scoreSuffix: "%" },
      { rank: 24, logo: "/logos/cobol.svg", name: "COBOL", score: 0.67, scoreSuffix: "%" },
      { rank: 25, logo: "/logos/abap.svg", name: "ABAP", score: 0.67, scoreSuffix: "%" },
      { rank: 26, logo: "/logos/sas.svg", name: "SAS", score: 0.66, scoreSuffix: "%" },
      { rank: 27, logo: "/logos/plsql.svg", name: "PL/SQL", score: 0.62, scoreSuffix: "%" },
      { rank: 28, logo: "/logos/ada.svg", name: "Ada", score: 0.61, scoreSuffix: "%" },
      { rank: 29, logo: "/logos/objective-c.svg", name: "Objective-C", score: 0.6, scoreSuffix: "%" },
      { rank: 30, logo: "/logos/ruby.svg", name: "Ruby", score: 0.54, scoreSuffix: "%" },
    ],
  },
  {
    key: "databases",
    label: "数据库",
    subtitle: "DB-Engines 2026 年 11 月 popularity 前 30 名",
    source: {
      name: "DB-Engines",
      url: "https://db-engines.com/en/ranking",
      metric: "Popularity Score",
      capturedAt: "2026-11-28",
      official: true,
    },
    items: [
      { rank: 1, logo: "/logos/oracle.svg", name: "Oracle", score: 1096.15 },
      { rank: 2, logo: "/logos/mysql.svg", name: "MySQL", score: 823.23 },
      { rank: 3, logo: "/logos/sql-server.svg", name: "Microsoft SQL Server", score: 693.53 },
      { rank: 4, logo: "/logos/postgresql.svg", name: "PostgreSQL", score: 689.69 },
      { rank: 5, logo: "/logos/mongodb.svg", name: "MongoDB", score: 366.14 },
      { rank: 6, logo: "/logos/snowflake.svg", name: "Snowflake", score: 218.29 },
      { rank: 7, logo: "/logos/databricks.svg", name: "Databricks", score: 176.76 },
      { rank: 8, logo: "/logos/redis.svg", name: "Redis", score: 163.29 },
      { rank: 9, logo: "/logos/ibm.svg", name: "IBM Db2", score: 102.1 },
      { rank: 10, logo: "/logos/cassandra.svg", name: "Apache Cassandra", score: 98.41 },
      { rank: 11, logo: "/logos/sqlite.svg", name: "SQLite", score: 94.68 },
      { rank: 12, logo: "/logos/elasticsearch.svg", name: "Elasticsearch", score: 91.92 },
      { rank: 13, logo: "/logos/mariadb.svg", name: "MariaDB", score: 75.07 },
      { rank: 14, logo: "/logos/splunk.svg", name: "Splunk", score: 72.92 },
      { rank: 15, logo: "/logos/azure-sql-database.svg", name: "Microsoft Azure SQL Database", score: 68.64 },
      { rank: 16, logo: "/logos/hive.svg", name: "Apache Hive", score: 66.98 },
      { rank: 17, logo: "/logos/microsoft-access.svg", name: "Microsoft Access", score: 64.62 },
      { rank: 18, logo: "/logos/dynamodb.svg", name: "Amazon DynamoDB", score: 52.08 },
      { rank: 19, logo: "/logos/bigquery.svg", name: "Google BigQuery", score: 48.44 },
      { rank: 20, logo: "/logos/neo4j.svg", name: "Neo4j", score: 47.55 },
      { rank: 21, logo: "/logos/sap.svg", name: "SAP HANA", score: 32.81 },
      { rank: 22, logo: "/logos/solr.svg", name: "Apache Solr", score: 31.55 },
      { rank: 23, logo: "/logos/teradata.svg", name: "Teradata", score: 30.41 },
      { rank: 24, logo: "/logos/filemaker.svg", name: "FileMaker", score: 30.11 },
      { rank: 25, logo: "/logos/clickhouse.svg", name: "ClickHouse", score: 26.53 },
      { rank: 26, logo: "/logos/postgis.svg", name: "PostGIS", score: 24.58 },
      { rank: 27, logo: "/logos/sap-ase.svg", name: "SAP Adaptive Server", score: 24.47 },
      { rank: 28, logo: "/logos/opensearch.svg", name: "OpenSearch", score: 22.86 },
      { rank: 29, logo: "/logos/spark.svg", name: "Apache Spark (SQL)", score: 21.33 },
      { rank: 30, logo: "/logos/cosmos-db.svg", name: "Microsoft Azure Cosmos DB", score: 21.05 },
    ],
  },
] as const satisfies readonly RankBoard[];
