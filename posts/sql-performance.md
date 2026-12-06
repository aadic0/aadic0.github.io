# SQL query performance across operating systems
Software performance evaluation | Python, PostgreSQL, MySQL

A team benchmark measuring client-observed SELECT latency through full result retrieval. The experiment uses deterministic datasets of 1M, 10M, and 50M rows and unindexed predicates returning 0.1%, 1%, or 10% of rows.

The Debian 12 runs used one warm-up and five measured repetitions per condition, with row counts and checksums verified across both database engines. CPU, memory and disk I/O telemetry were collected during the 50M-row runs.

The wider experiment is in progress. Final cross-platform comparisons and conclusions are not yet published.
