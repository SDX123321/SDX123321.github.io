import type { NavLink } from '../types/course'
export const COURSE_NAV: Record<string, NavLink[]> = {
  'data-structures': [
    {
      id: 'ds-basics',
      label: '线性表、栈队列与数组矩阵',
    },
    {
      id: 'ds-trees-search',
      label: '树、集合、查找与散列表',
    },
    {
      id: 'ds-graph-sort',
      label: '图与内部排序',
    },
    {
      id: 'ds-pdfs',
      label: '课堂课件与习题答案 PDF',
    },
  ],
  'computer-organization': [
    {
      id: 'co-notes',
      label: '数据表示与运算速算笔记',
    },
    {
      id: 'co-slides',
      label: '分章节课件 PDF',
    },
  ],
  'computer-networks': [
    {
      id: 'cn-notes',
      label: '重点章节速记笔记',
    },
    {
      id: 'cn-slides',
      label: '第 1–6 章课件 PDF',
    },
  ],
  'university-physics': [
    {
      id: 'phys1',
      label: '大学物理（上）复习讲义与答案',
    },
    {
      id: 'phys2',
      label: '大学物理（下）振动与光学课件',
    },
  ],
  'physics-lab': [
    {
      id: 'lab-projects',
      label: '实验项目课件',
    },
    {
      id: 'lab-theory',
      label: '理论复习与真题题库',
    },
  ],
  discrete: [
    {
      id: 'discrete-ch1',
      label: '第 1 章课堂讲义',
    },
    {
      id: 'discrete-ch2',
      label: '第 2 章课堂讲义',
    },
    {
      id: 'discrete-ch3',
      label: '第 3 章课堂讲义',
    },
    {
      id: 'discrete-ch4',
      label: '第 4 章课堂讲义',
    },
  ],
  'modern-history': [
    {
      id: 'history-method',
      label: '题型分布与答题方法',
    },
    {
      id: 'history-terms',
      label: '名词解释高频词条',
    },
    {
      id: 'history-pdfs',
      label: '真题与参考答案 PDF',
    },
  ],
  cet6: [
    {
      id: 'cet6-listening',
      label: '六级听力真题在线播放',
    },
    {
      id: 'cet6-papers-2023',
      label: '2023 年六级真题解析',
    },
    {
      id: 'cet6-papers-more',
      label: '2024 年六级真题解析',
    },
    {
      id: 'cet6-biz-notes-1',
      label: '商务英语综合与词汇',
    },
    {
      id: 'cet6-biz-notes-2',
      label: '商务英语期末与案例框架',
    },
  ],
  culture: [
    {
      id: 'culture-outline',
      label: '复习大纲与纲要整理',
    },
    {
      id: 'culture-exams',
      label: '期末试卷与参考答案',
    },
  ],

  algorithm: [
    {
      id: 'home',
      label: '首页',
      keywords: '',
    },
    {
      id: 'ch1',
      label: '第1章 算法概述',
      keywords: '',
    },
    {
      id: 'ch2',
      label: '第2章 递归与分治',
      keywords: '',
    },
    {
      id: 'ch3',
      label: '第3章 动态规划',
      keywords: '',
    },
    {
      id: 'ch4',
      label: '第4章 贪心算法',
      keywords: '',
    },
    {
      id: 'ch5',
      label: '第5章 回溯法',
      keywords: '',
    },
    {
      id: 'ch6',
      label: '第6章 分支限界法',
      keywords: '',
    },
    {
      id: 'ch7',
      label: '第7章 随机化方法',
      keywords: '',
    },
    {
      id: 'compare',
      label: '算法对比总结',
      keywords: '',
    },
    {
      id: 'quiz-all',
      label: '<span class="icon">&#9999;&#65039;</span>综合测验',
      keywords: '',
    },
  ],
  calculus: [
    {
      id: 'exam-info',
      label: '分值分布',
      keywords: '',
    },
    {
      id: 'ode',
      label: '二阶常系数方程',
      keywords: '',
    },
    {
      id: 'pde-partial',
      label: '偏导数计算 <span class="tag tag-L">必考</span>',
      keywords: '',
    },
    {
      id: 'pde-chain',
      label: '复合函数求导 <span class="tag tag-L">必考</span>',
      keywords: '',
    },
    {
      id: 'pde-continuous',
      label: '分段函数讨论',
      keywords: '',
    },
    {
      id: 'pde-dir',
      label: '方向导数与梯度',
      keywords: '',
    },
    {
      id: 'pde-extreme',
      label: '极值与最值',
      keywords: '',
    },
    {
      id: 'int-multiple',
      label: '重积分',
      keywords: '',
    },
    {
      id: 'int-green',
      label: '格林公式 <span class="tag tag-L">重点</span>',
      keywords: '',
    },
    {
      id: 'int-gauss',
      label: '高斯公式',
      keywords: '',
    },
    {
      id: 'complex-derive',
      label: '可导性与解析性',
      keywords: '',
    },
    {
      id: 'complex-integral',
      label: '柯西积分公式',
      keywords: '',
    },
    {
      id: 'quiz',
      label: '综合练习',
      keywords: '',
    },
  ],
  dsp: [
    {
      id: 'exam-info',
      label: '考试要点',
      keywords: '',
    },
    {
      id: 'ch1-signals',
      label: '离散时间信号',
      keywords: '',
    },
    {
      id: 'ch1-transforms',
      label: '变换域分析',
      keywords: '',
    },
    {
      id: 'ch1-systems',
      label: '离散时间系统',
      keywords: '',
    },
    {
      id: 'ch2',
      label: '采样定理',
      keywords: '',
    },
    {
      id: 'ch3-dft',
      label: 'DFT 变换',
      keywords: '',
    },
    {
      id: 'ch3-fft',
      label: 'FFT 快速算法',
      keywords: '',
    },
    {
      id: 'ch3-apps',
      label: 'FFT 应用',
      keywords: '',
    },
    {
      id: 'ch4-analog',
      label: '模拟滤波器',
      keywords: '',
    },
    {
      id: 'ch4-impulse',
      label: '脉冲响应不变法',
      keywords: '',
    },
    {
      id: 'ch4-bilinear',
      label: '双线性变换法',
      keywords: '',
    },
    {
      id: 'ch5-features',
      label: 'FIR 特点',
      keywords: '',
    },
    {
      id: 'ch5-linear',
      label: '线性相位',
      keywords: '',
    },
    {
      id: 'ch5-zero',
      label: '零点特性',
      keywords: '',
    },
    {
      id: 'ch6-struct-iir',
      label: 'IIR 结构 <span class="tag tag-L">重点</span>',
      keywords: '',
    },
    {
      id: 'ch6-struct-fir',
      label: 'FIR 结构 <span class="tag tag-L">重点</span>',
      keywords: '',
    },
    {
      id: 'ch6-quant',
      label: '有限字长效应</span>',
      keywords: '',
    },
    {
      id: 'quiz',
      label: '综合练习',
      keywords: '',
    },
  ],
  maogai: [
    {
      id: 'materials',
      label: '资料下载',
      keywords: '',
    },
  ],
  os: [
    {
      id: 'ch1',
      label: '第一章 概述',
      keywords: '',
    },
    {
      id: 'ch2',
      label: '第二章 处理器管理',
      keywords: '',
    },
    {
      id: 'ch2-proc',
      label: '2.1 进程 <span class="tag tag-L">重点</span>',
      keywords: '',
    },
    {
      id: 'ch2-sched',
      label: '2.2 调度算法 <span class="tag tag-L">重点</span>',
      keywords: '',
    },
    {
      id: 'ch2-sync',
      label: '2.3 同步与互斥 <span class="tag tag-L">重点</span>',
      keywords: '',
    },
    {
      id: 'ch2-deadlock',
      label: '2.4 死锁 <span class="tag tag-L">重点</span>',
      keywords: '',
    },
    {
      id: 'ch3',
      label: '第三章 存储管理',
      keywords: '',
    },
    {
      id: 'ch3-page',
      label: '3.1 分页存储',
      keywords: '',
    },
    {
      id: 'ch3-replace',
      label: '3.2 页面置换算法 <span class="tag tag-L">重点</span>',
      keywords: '',
    },
    {
      id: 'ch4',
      label: '第四章 设备管理',
      keywords: '',
    },
    {
      id: 'ch4-disk',
      label: '4.1 磁盘调度算法',
      keywords: '',
    },
    {
      id: 'ch5',
      label: '第五章 文件系统',
      keywords: '',
    },
    {
      id: 'exam',
      label: '考试信息',
      keywords: '',
    },
    {
      id: 'quiz',
      label: '自测练习',
      keywords: '',
    },
  ],
  probability: [
    {
      id: 'ch1',
      label: 'Ch1 随机事件及其概率',
      keywords: '',
    },
    {
      id: 'ch2',
      label: 'Ch2 随机变量及其分布',
      keywords: '',
    },
    {
      id: 'ch3',
      label: 'Ch3 多维随机变量及其分布',
      keywords: '',
    },
    {
      id: 'ch4',
      label: 'Ch4 随机变量的数字特征',
      keywords: '',
    },
    {
      id: 'ch5',
      label: 'Ch5 大数定律与中心极限定理',
      keywords: '',
    },
    {
      id: 'ch6',
      label: 'Ch6 三大抽样分布',
      keywords: '',
    },
    {
      id: 'ch7',
      label: 'Ch7 参数估计',
      keywords: '',
    },
    {
      id: 'ch8',
      label: 'Ch8 假设检验',
      keywords: '',
    },
    {
      id: 'distributions',
      label: '常用分布速查表',
      keywords: '',
    },
    {
      id: 'formulas',
      label: '核心公式汇总',
      keywords: '',
    },
    {
      id: 'formula-sheet',
      label: '默写题公式速查',
      keywords: '',
    },
    {
      id: 'tips',
      label: '易错点与考试提示',
      keywords: '',
    },
    {
      id: 'quiz',
      label: '自测练习',
      keywords: '',
    },
  ],
  signals: [
    {
      id: 'exam-info',
      label: '考试信息',
      keywords: '',
    },
    {
      id: 'ch1-basic',
      label: '信号分类',
      keywords: '',
    },
    {
      id: 'ch1-system',
      label: '系统分类',
      keywords: '',
    },
    {
      id: 'ch1-quiz',
      label: '第1章 自测',
      keywords: '',
    },
    {
      id: 'ch2-signals',
      label: '典型连续信号',
      keywords: '',
    },
    {
      id: 'ch2-convolution',
      label: '卷积运算',
      keywords: '',
    },
    {
      id: 'ch2-response',
      label: '系统响应',
      keywords: '',
    },
    {
      id: 'ch3-discrete',
      label: '离散信号与运算',
      keywords: '',
    },
    {
      id: 'ch3-conv',
      label: '离散卷积',
      keywords: '',
    },
    {
      id: 'ch4-fourier',
      label: '傅里叶级数',
      keywords: '',
    },
    {
      id: 'ch4-ft',
      label: '傅里叶变换',
      keywords: '',
    },
    {
      id: 'ch4-sampling',
      label: '采样定理',
      keywords: '',
    },
    {
      id: 'ch4-filter',
      label: '无失真与滤波',
      keywords: '',
    },
    {
      id: 'ch5-laplace',
      label: '拉普拉斯变换',
      keywords: '',
    },
    {
      id: 'ch5-hs',
      label: '系统函数 H(s)',
      keywords: '',
    },
    {
      id: 'ch5-simulation',
      label: '连续系统模拟',
      keywords: '',
    },
    {
      id: 'ch6-z',
      label: 'Z 变换',
      keywords: '',
    },
    {
      id: 'ch6-hz',
      label: '系统函数 H(z)',
      keywords: '',
    },
    {
      id: 'quiz',
      label: '综合练习',
      keywords: '',
    },
  ],
  'software-engineering': [
    {
      id: 'exam-intel',
      label: '考前情报',
      keywords: '半开卷 题型 录音',
    },
    {
      id: 'textbook-map',
      label: '教材页码地图',
      keywords: '书页 页码 标注 范围',
    },
    {
      id: 'ppt-map',
      label: 'PPT 重点全景',
      keywords: '课件 高频 考点 练习',
    },
    {
      id: 'ppt-exercises',
      label: 'PPT 课堂练习',
      keywords: '教材 习题 原文 批注',
      children: [
        {
          id: 'se-ex-ethics',
          label: '教材 1.10 伦理讨论题',
        },
        {
          id: 'se-ex-process',
          label: '教材 2.1 过程模型选型',
        },
        {
          id: 'se-ex-arch',
          label: '教材 6.6–6.8 架构选型',
        },
      ],
    },
    {
      id: 'ch1',
      label: 'Ch1 软件工程导论',
      keywords: 'software engineering 产品质量',
      children: [
        {
          id: 'ch1-topic-1',
          label: '填空：personal vs professional',
        },
        {
          id: 'ch1-topic-2',
          label: '简答：四个质量属性',
        },
        {
          id: 'ch1-topic-3',
          label: '三空填空：四个过程活动',
        },
      ],
    },
    {
      id: 'ch2',
      label: 'Ch2 软件过程',
      keywords: 'waterfall incremental reuse',
      children: [
        {
          id: 'ch2-topic-1',
          label: '大题 2.1：过程模型选型',
        },
        {
          id: 'ch2-topic-2',
          label: '简答：变更预期与容忍',
        },
        {
          id: 'ch2-topic-3',
          label: '画图：V-model 测试配对',
        },
        {
          id: 'ch2-topic-4',
          label: '简答：过程改进循环',
        },
      ],
    },
    {
      id: 'ch3',
      label: 'Ch3 敏捷开发',
      keywords: 'agile XP Scrum',
      children: [
        {
          id: 'ch3-topic-1',
          label: '辨析：敏捷四价值观',
        },
        {
          id: 'ch3-topic-2',
          label: '配对：Scrum 与 XP 术语',
        },
        {
          id: 'ch3-topic-3',
          label: '简答：XP 核心实践',
        },
        {
          id: 'ch3-topic-4',
          label: '论述：敏捷适用边界',
        },
      ],
    },
    {
      id: 'ch4',
      label: 'Ch4 需求工程',
      keywords: 'functional non-functional specification',
      children: [
        {
          id: 'ch4-topic-1',
          label: '大题：非功能需求可测化',
        },
        {
          id: 'ch4-topic-2',
          label: '实验一模板：结构化规格表',
        },
        {
          id: 'ch4-topic-3',
          label: '简答：需求螺旋过程',
        },
      ],
    },
    {
      id: 'ch5',
      label: 'Ch5 系统建模',
      keywords: 'use case class sequence state',
      children: [
        {
          id: 'ch5-topic-1',
          label: '实验二：用例图与用例表',
        },
        {
          id: 'ch5-topic-2',
          label: '识图：类图关系符号',
        },
        {
          id: 'ch5-topic-3',
          label: '建模辨析：场景选图',
        },
      ],
    },
    {
      id: 'ch6',
      label: 'Ch6 架构设计',
      keywords: 'layered client-server repository',
      children: [
        {
          id: 'ch6-topic-1',
          label: '实验三：架构模式选型',
        },
        {
          id: 'ch6-topic-2',
          label: '背诵：四类应用架构',
        },
        {
          id: 'ch6-topic-3',
          label: '简答：4+1 视图与权衡',
        },
      ],
    },
    {
      id: 'ch7',
      label: 'Ch7 设计与实现',
      keywords: 'object-oriented design UML',
      children: [
        {
          id: 'ch7-topic-1',
          label: 'Quiz：OOD 五个关键活动',
        },
        {
          id: 'ch7-topic-2',
          label: '补图：设计模型与接口',
        },
        {
          id: 'ch7-topic-3',
          label: '简答：设计模式与开源许可证',
        },
      ],
    },
    {
      id: 'ch8',
      label: 'Ch8 软件测试',
      keywords: 'equivalence partitions stress testing',
      children: [
        {
          id: 'ch8-topic-1',
          label: '实验五：等价类与边界值',
        },
        {
          id: 'ch8-topic-2',
          label: '简答：压力测试与用户测试',
        },
        {
          id: 'ch8-topic-3',
          label: '填空：验证 vs 确认',
        },
        {
          id: 'ch8-topic-4',
          label: '对比：系统测试 vs 发布测试',
        },
      ],
    },
    {
      id: 'ch9',
      label: 'Ch9 软件演化',
      keywords: 'legacy maintenance evolution',
      children: [
        {
          id: 'ch9-topic-1',
          label: '简答：演化 vs 维护服务',
        },
        {
          id: 'ch9-topic-2',
          label: '决策：遗留系统四象限',
        },
        {
          id: 'ch9-topic-3',
          label: '填空：四种维护与再工程',
        },
      ],
    },
    {
      id: 'ch22',
      label: 'Ch22 项目管理',
      keywords: 'risk people teamwork',
      children: [
        {
          id: 'ch22-topic-1',
          label: '风险题：三分类与应对',
        },
        {
          id: 'ch22-topic-2',
          label: '讨论：人员四因素与团队',
        },
        {
          id: 'ch22-topic-3',
          label: '简答：五项管理活动',
        },
      ],
    },
    {
      id: 'page-notes',
      label: '逐页详注 292 页',
      keywords: '书页 原文 批注 P3 P652',
    },
    {
      id: 'exam-practice',
      label: '实验大题模板',
      keywords: '60 分 用例 架构 测试',
      children: [
        {
          id: 'se-lab-1',
          label: '实验一：用例 + 需求规格',
        },
        {
          id: 'se-lab-2',
          label: '实验二：系统建模图',
        },
        {
          id: 'se-lab-3',
          label: '实验三：架构设计',
        },
        {
          id: 'se-lab-5',
          label: '实验五：测试用例设计',
        },
      ],
    },
    {
      id: 'drills',
      label: '三空填空与简答',
      keywords: '填空 简答 讨论',
    },
    {
      id: 'quiz',
      label: '综合自测',
      keywords: '选择题 错题本',
    },
  ],
  database: [
    {
      id: 'exam-scope',
      label: '重点分布与考前速记',
      keywords: '录音时间 题型分布 优先级 速记清单',
      children: [
        {
          id: 'cheat-sheet',
          label: '考前速记清单',
        },
        {
          id: 'db-exam-question-forecast',
          label: '考点 × 可能题型预测',
        },
        {
          id: 'db-pred-ex6',
          label: '习题 6 点名原题精解（4/5/6）',
        },
        {
          id: 'db-pred-integrated-calc',
          label: '规范化综合大题预测',
        },
      ],
    },
    {
      id: 'intro',
      label: '第 1 章 绪论与数据模型',
      keywords:
        '数据模型三要素 三级模式 两级映像 数据独立性 数据管理三阶段 网状模型 虚拟结点 冗余结点 实体型 实体集 域',
      children: [
        {
          id: 'data-model-elements',
          label: '数据模型三要素与数据建模两步',
        },
        {
          id: 'three-schema-independence',
          label: '三级模式结构与两级数据独立性',
        },
        {
          id: 'ppt-c1-data-mgmt-stages',
          label: '数据管理三阶段与文件系统易错点',
        },
        {
          id: 'ppt-c1-concept-model-terms',
          label: '概念模型术语与多元联系',
        },
        {
          id: 'ppt-c1-hier-network',
          label: '层次 vs 网状模型与 m:n 分解',
        },
      ],
    },
    {
      id: 'relational',
      label: '第 2 章 关系模型与关系代数',
      keywords:
        '候选码 外码 关系代数 自然连接 除法 SPJ 习题2第6题 笛卡尔积 关系性质 运算符优先级 象集 除法 自引用外码',
      children: [
        {
          id: 'keys-integrity',
          label: '码的层次与三类完整性',
        },
        {
          id: 'relational-ops',
          label: '关系代数 8 种运算与自然连接',
        },
        {
          id: 'db-spj',
          label: 'SPJ 数据库（录音原题）',
        },
        {
          id: 'ppt-c2-cartesian-formal',
          label: '笛卡尔积与关系形式化六性质',
        },
        {
          id: 'ppt-c2-algebra-priority',
          label: '关系代数运算符优先级',
        },
        {
          id: 'ppt-c2-division-join-examples',
          label: '象集与除法多表综合演算',
        },
      ],
    },
    {
      id: 'sql',
      label: '第 3 章 关系数据库标准语言 SQL',
      keywords:
        'SELECT GROUP BY HAVING 外连接 NOT EXISTS 视图 习题3第5题 CREATE SCHEMA 聚簇索引 ESCAPE ANY ALL INTERSECT EXCEPT CASCADE',
      children: [
        {
          id: 'db-sql-templates',
          label: '查询语句的五个高频模板',
        },
        {
          id: 'db-view',
          label: '视图：虚表特征与可更新性',
        },
        {
          id: 'ppt-c3-schema-table',
          label: '课件补充：CREATE SCHEMA 与表约束修改',
        },
        {
          id: 'ppt-c3-index',
          label: '索引：UNIQUE 与聚簇 CLUSTER',
        },
        {
          id: 'ppt-c3-like-null-order',
          label: 'LIKE 转义、NULL 与三值逻辑',
        },
        {
          id: 'ppt-c3-any-all',
          label: 'ANY / ALL 与集函数等价转换',
        },
        {
          id: 'ppt-c3-subquery-replace',
          label: 'EXISTS 替换、集合运算与 NULL 陷阱',
        },
        {
          id: 'ppt-c3-dml-subquery',
          label: '带子查询的 INSERT / UPDATE / DELETE',
        },
        {
          id: 'ppt-c3-view-details',
          label: '视图不可更新全清单与转换限制',
        },
      ],
    },
    {
      id: 'security',
      label: '第 4 章 数据库安全性',
      keywords:
        'GRANT REVOKE CASCADE 角色 DAC MAC 审计 TCSEC MAC 绝密密级 上读下写 许可证级别 CREATE USER RESOURCE AUDIT 统计数据库',
      children: [
        {
          id: 'db-security-matrix',
          label: '授权语法与 DAC / MAC / 角色',
        },
        {
          id: 'ppt-c4-privileges-user',
          label: '权限对象表与 CONNECT/RESOURCE/DBA',
        },
        {
          id: 'ppt-c4-mac-rules',
          label: 'MAC 密级标记与修正写规则',
        },
        {
          id: 'ppt-c4-role-view-audit',
          label: '角色、视图配合授权与审计加密',
        },
      ],
    },
    {
      id: 'integrity',
      label: '第 5 章 数据库完整性',
      keywords:
        '实体完整性 参照完整性 CHECK 违约处理 触发器 BEFORE AFTER CONSTRAINT DROP CONSTRAINT ASSERTION 断言 触发器先后顺序 B+树唯一性',
      children: [
        {
          id: 'db-integrity-rules',
          label: '三类完整性与违约处理',
        },
        {
          id: 'referential-actions',
          label: '参照完整性的 4 种破坏情况与处理',
        },
        {
          id: 'db-trigger',
          label: '触发器：ECA 规则与 BEFORE / AFTER',
        },
        {
          id: 'ppt-c5-named-constraints',
          label: 'CONSTRAINT 命名子句与 ALTER 修改',
        },
        {
          id: 'ppt-c5-assertion',
          label: '断言 CREATE ASSERTION 与 CHECK 区别',
        },
        {
          id: 'ppt-c5-trigger-chain-order',
          label: '多触发器联动执行顺序推演',
        },
      ],
    },
    {
      id: 'theory',
      label: '第 6 章 关系数据理论',
      keywords:
        '函数依赖 候选码 闭包 最小依赖集 2NF 3NF BCNF 4NF 多值依赖 MVD 对称性 Teaching 平凡多值依赖 5NF R(U,D,DOM,F)',
      children: [
        {
          id: 'why-normalization',
          label: '为什么需要规范化：四类数据异常',
        },
        {
          id: 'functional-dependency',
          label: '函数依赖与码的直观含义',
        },
        {
          id: 'normal-forms',
          label: '范式阶梯与闭包实验室',
        },
        {
          id: 'armstrong-closure',
          label: '属性闭包与 Armstrong 公理',
        },
        {
          id: 'nf-decision-guide',
          label: '范式判断四步实操法',
        },
        {
          id: 'lossless-decomposition',
          label: '模式分解与无损连接判定',
        },
        {
          id: 'db-mincover',
          label: '最小依赖集：三步手算大题',
        },
        {
          id: 'ppt-c6-bcnf-shortcuts',
          label: '单候选码 3NF 即 BCNF 等快判定理',
        },
        {
          id: 'ppt-c6-mvd-theory',
          label: '多值依赖 MVD 严格定义与六条性质',
        },
      ],
    },
    {
      id: 'design',
      label: '第 7 章 数据库设计',
      keywords:
        '六阶段 E-R 图 三类冲突 属性冲突 命名冲突 结构冲突 关系模型转换 例7.1 例7.2 例7.3 高校本科教务管理 学生学籍 教师教学 视图集成 习题7 数据字典 数据流 DFD',
      children: [
        { id: 'design-phases', label: '数据库设计六阶段与各级模式' },
        { id: 'db-conflict', label: '分 E-R 图合并的三类冲突（小题）' },
        { id: 'db-er-mapping', label: 'E-R 图向关系模型的转换规则' },
        { id: 'ch7-examples', label: '课本例题全解（例 7.1–7.3）' },
        { id: 'ch7-book-exercises', label: '课本习题 7 精选全解（E-R 设计与范式）' },
        { id: 'ppt-c7-requirement-dd', label: '课件补充：需求分析调查与数据字典五要素' },
        { id: 'ppt-c7-abstraction-attr', label: '课件补充：三种数据抽象与实体属性准则' },
        { id: 'ppt-c7-eliminate-redundancy', label: '课件补充：消除冗余的最小覆盖差集法' },
        { id: 'ppt-c7-self-join-efficiency', label: '课件补充：自联系与 1:1 合并效率' },
      ],
    },
    {
      id: 'programming',
      label: '第 8 章 数据库编程',
      keywords:
        '例8.1 例8.2 例8.3 例8.4 例8.5 例8.6 例8.7 例8.8 例8.9 例8.10 例8.11 例8.12 例8.13 例8.14 WITH RECURSIVE 递归查询 内置函数 游标 存储过程 存储函数 JDBC CallableStatement PreparedStatement MVC 连接池 DAO ORM 习题8 嵌入式 SQL ESQL SQLCA SQLCODE CURRENT OF T-SQL 54321 1521 1433',
      children: [
        { id: 'plsql-blocks', label: '过程化 SQL 块结构与流程控制' },
        { id: 'db-cursor', label: '游标四步（录音点名）' },
        { id: 'db-procedure', label: '存储过程与存储函数' },
        { id: 'db-jdbc', label: 'JDBC 常用类与工作流程' },
        { id: 'ch8-examples', label: '课本例题全解（例 8.1–8.14）' },
        { id: 'ch8-book-exercises', label: '课本习题 8 全解（1–4 题）' },
        { id: 'ch8-knowledge-cards', label: '简答与补充知识卡（存储函数/JDBC 类）' },
        { id: 'ppt-c8-esql-comm', label: '课件补充：嵌入式 SQL 通信机制' },
        { id: 'ppt-c8-esql-nocursor', label: '课件补充：ESQL 不用游标语句与 SQLCODE' },
        { id: 'ppt-c8-esql-current', label: '课件补充：ESQL 游标与 CURRENT 更新删除' },
        { id: 'ppt-c8-esql-comm', label: '课件补充：嵌入式 SQL 通信机制' },
        { id: 'ppt-c8-tsql-vs-plsql', label: '课件补充：T-SQL 与标准过程化 SQL 对照' },
        { id: 'ppt-c8-named-block-spj', label: '课件补充：命名块与存储过程练习' },
        { id: 'ppt-c8-jdbc-deep', label: '课件补充：JDBC 体系、端口、注入与资源释放' },
      ],
    },
    {
      id: 'templates',
      label: '题型与答题模板',
      keywords: '除法手算 求候选码 最小依赖集 范式判断 游标模板',
      children: [
        {
          id: 'tpl-algebra',
          label: '关系代数计算题',
        },
        {
          id: 'tpl-keys',
          label: '求候选码',
        },
        {
          id: 'tpl-mincover',
          label: '求最小依赖集',
        },
        {
          id: 'tpl-normalform',
          label: '范式判断',
        },
        {
          id: 'tpl-er',
          label: 'E-R 图转关系模型',
        },
        {
          id: 'tpl-cursor',
          label: '游标编程',
        },
        {
          id: 'tpl-grant',
          label: '授权语句',
        },
      ],
    },
  ],
  marxism: [
    {
      id: 'preface',
      label: '前言',
    },
    {
      id: 'intro',
      label: '导论',
    },
    {
      id: 'ch1',
      label: 'Ⅰ 世界的物质性及发展规律',
    },
    {
      id: 'ch2',
      label: 'Ⅱ 实践与认识及其发展规律',
    },
    {
      id: 'ch3',
      label: 'Ⅲ 人类社会及其发展规律',
    },
    {
      id: 'ch4',
      label: 'Ⅳ 资本主义的本质及规律',
    },
    {
      id: 'ch5',
      label: 'Ⅴ 资本主义的发展及其趋势',
    },
    {
      id: 'ch6',
      label: 'Ⅵ 社会主义的发展及其规律',
    },
    {
      id: 'ch7',
      label: 'Ⅶ 共产主义崇高理想及其最终实现',
    },
    {
      id: 'bonus',
      label: '附加 · 材料题素材',
    },
    {
      id: 'quiz',
      label: '章节自测练习',
    },
  ],
  graphics: [
    {
      id: 'question-type-forecast',
      label: '考点 × 题型预测总表（按分值权重）',
      keywords: '题型预测 分值 单选 填空 简答 计算 复习优先级',
    },
    {
      id: 'cg-math-matrices',
      label: '数学符号与矩阵规范',
      keywords: '齐次坐标 矩阵 bmatrix 平移 比例 旋转 反射 错切 行向量',
    },
    {
      id: 'cg-calc-30',
      label: '计算 30 分 · 三大母题与变式',
      keywords: 'Bresenham de Casteljau Bezier 复合变换矩阵 绕任意点旋转',
    },
    {
      id: 'cg-essay-20',
      label: '简答 20 分 · 满分模板与备选',
      keywords: '拉格朗日插值 C1 G1 扫描线四步骤 反走样 Bezier 性质',
    },
    {
      id: 'cg-mcq-fill-50',
      label: '基础 50 分 · 单选与填空精练',
      keywords: '波长 交点计数 RGB Phong 曲率 边界标志 Z-Buffer 三视图',
    },
    {
      id: 'exam-scope',
      label: '重点分布与考前速记',
    },
    {
      id: 'intro',
      label: '第 1 章 · 导论',
    },
    {
      id: 'raster',
      label: '第 3 章 · 基本图元的扫描转换',
    },
    {
      id: 'antialias',
      label: '第 3 章 · 反走样与 Wu 算法',
    },
    {
      id: 'filling',
      label: '第 4 章 · 多边形填充',
    },
    {
      id: 'transform',
      label: '第 5 章 · 二维变换与裁剪',
    },
    {
      id: 'projection',
      label: '第 6 章 · 三维变换与投影',
    },
    {
      id: 'curves',
      label: '第 7 章 · 自由曲线曲面',
    },
    {
      id: 'modeling',
      label: '第 8 章 · 建模与消隐',
    },
    {
      id: 'rendering',
      label: '第 9 章 · 光照模型',
    },
    {
      id: 'texture',
      label: '第 10 章 · 纹理映射',
    },
    {
      id: 'calibration',
      label: '录音转写校正与用词口径',
    },
    {
      id: 'figures',
      label: '教材图形与跨页提示',
    },
  ],
  image: [
    {
      id: 'intro',
      label: '第 1 章 · 图像处理概论',
    },
    {
      id: 'basics',
      label: '第 2 章 · 数字图像处理基础',
    },
    {
      id: 'enhancement',
      label: '第 3 章 · 图像增强',
    },
    {
      id: 'geometry',
      label: '第 4 章 · 图像的几何变换',
    },
    {
      id: 'frequency',
      label: '第 5 章 · 频域处理',
    },
    {
      id: 'segmentation',
      label: '第 7 章 · 图像分割',
    },
  ],
  'machine-learning': [
    {
      id: 'exam-blueprint',
      label: '考情总览与分值地图',
      keywords: '选择 填空 判断 简答 计算 算法设计 分值 50分 时间',
    },
    {
      id: 'ml-type-forecast',
      label: '题型预测与换题防错',
      keywords: '变式 判断题 K3 K-Means 绝对距离 欧氏距离 偷换概念 权重共享',
      children: [
        { id: 'ml-forecast-big-variants', label: '简答换壳追问预测' },
        { id: 'ml-forecast-calc-variants', label: 'K-Means K=3 手算变式' },
        { id: 'ml-forecast-tf-pitfalls', label: '判断题偷换概念句式' },
      ],
    },
    {
      id: 'algorithm-design',
      label: '算法设计 10分 · 图像搜索平台',
      keywords: '框图 伪代码 预处理 特征提取 相似度 检索流程 CNN',
    },
    {
      id: 'kmeans-calc',
      label: '计算题 10分 · K-Means 手算',
      keywords: 'K均值 聚类 初始中心 欧氏距离 绝对距离 迭代收敛',
    },
    {
      id: 'essay-exam',
      label: '简答 30分 · 5 道背诵模板',
      keywords: '过拟合欠拟合 GRU 门控 Bagging Boosting EM M步 自编码器',
    },
    {
      id: 'foundations',
      label: '小题速记一 · 范式/泛化/KNN/优化',
      keywords: '监督无监督强化 泛化 超参数 mini-batch KNN回归 L1 L2 学习率',
    },
    {
      id: 'optimization',
      label: '小题速记二 · 梯度/解析解/指标/MLE',
      keywords: '梯度方向 线性回归解析解 Sigmoid Tanh ReLU Precision Recall F1 最大似然 L1范数',
    },
    {
      id: 'neighbors',
      label: '小题速记三 · SVM/决策树/PCA',
      keywords: '支持向量机 最大间隔 核函数 ID3 信息增益 CART 基尼指数 PCA 主成分方差',
    },
    {
      id: 'networks',
      label: '小题速记四 · RNN/激活/BP/CNN基础',
      keywords: 'RNN 隐藏状态 激活函数 非线性 反向传播 BP 权重共享 最大池化 CNN',
    },
    {
      id: 'cnn',
      label: '小题速记五 · 概率图模型/HMM/FM 与自测',
      keywords: 'HMM 隐藏状态 贝叶斯网络 有向无环图 因子分解机 隐向量 综合自测',
    },
  ],
}
