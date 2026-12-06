# VectorQuery
Column-oriented analytical engine | C++23

An in-memory query engine using column-oriented storage and zero-copy std::span views for contiguous scans. Predicate filtering is fused with SUM and COUNT in a single-pass scalar kernel to avoid intermediate allocations and extra passes.

Throughput was measured with Google Benchmark across predicate selectivities and datasets up to 8.4 million rows (96 MiB). The engine was validated with 26 automated tests and AddressSanitizer and UndefinedBehaviorSanitizer checks.

[GitHub repository](https://github.com/aadic0/vector-query)
