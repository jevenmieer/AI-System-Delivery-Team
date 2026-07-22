# Ousterhout × Beck 关键短引文

> 只保留用于核对认知提取的短句。省略号和中文说明不冒充逐字原文；来源编号对应 [01-sources.md](01-sources.md)。

## Ousterhout

1. “The greatest performance improvement of all is when a system goes from not-working to working.” —— O3，反对过早优化。
2. “Use your intuition to ask questions, not to answer them.” —— O3，直觉与证据边界。
3. “Facts precede concepts.” —— O3，事实先于抽象。
4. “If you don't know what the problem was, you haven't fixed it.” —— O3，根因验收。
5. “If it hasn't been used, it doesn't work.” —— O3，真实使用反馈。
6. “There are 2 kinds of software ... starts out crappy and eventually becomes great ... or stays that way.” —— O3，持续改进。
7. “The three most powerful words for building credibility are ‘I don't know’.” —— O3，诚实边界。
8. “Performance measurements should be considered guilty until proven innocent.” —— O4，测量可信度。
9. “I cannot recall a single one in which the first results were correct.” —— O4，初始性能数据的过程失败。
10. “my current hypothesis — my working hypothesis” —— O6 00:01:25，可反驳原则。
11. “I can't give you a precise formula for exactly when.” —— O6 00:03:38，设计投入边界。
12. “working code is the ultimate goal, but it's not just working code today” —— O6 00:43:49，长期时间尺度。

## Beck

13. “TDD Isn't Design. It's Design Feedback.” —— B1，方法正式纠偏。
14. “You have to make the design decisions.” —— B1，人的设计责任。
15. “Nobody with any sense says TDD replaces the need for design.” —— B1，排除过度主张。
16. “Maybe experiment with just how few implementation design decisions you really need to make.” —— B1，小实验替代教条。
17. “TDD doesn't do anything for you.” —— B2，工具不能替代判断。
18. “Why does it have to be just one of these?” —— B2，拒绝测试/设计/协作单选分类。
19. “The master learns to solve ... bigger problems ... by solving fewer problems at once.” —— B3，一次解决更少问题。
20. “When faced with a hard change, first make it easy ... then make the easy change.” —— B3，先易后变。
21. “Call your shot.” —— B3，运行前提出具体预测。
22. “I do not have the answer for which skills are in the 90% & which are in the 10%.” —— B5，公开未知。
23. “I'm extrapolating wildly from a couple of experiences, which is what I do.” —— B5，标注证据强度。
24. “Are we learning all we can?” —— B6，用学习替代方法正确性争论。

## 引文使用限制

- 不用这些短句冒充两人的完整立场。
- 不把 `[共识]` 结论写成任一人的直接引语。
- 涉及 TDD 时同时保留 Beck 的设计责任和 Ousterhout 的完整抽象质疑。
- 涉及性能时必须配合工作负载、基线、内部指标和因果验证，不把金句当测量。
