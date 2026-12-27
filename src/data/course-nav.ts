import type { NavLink } from '../types/course'
export const COURSE_NAV: Record<string, NavLink[]> = {
  algorithm: [
    {
      id: 'home',
      label: '<span class="icon">&#127968;</span>首页',
      keywords: '',
    },
    {
      id: 'ch1',
      label: '<span class="icon">&#128214;</span>第1章 算法概述',
      keywords: '',
    },
    {
      id: 'ch2',
      label: '<span class="icon">&#128260;</span>第2章 递归与分治',
      keywords: '',
    },
    {
      id: 'ch3',
      label: '<span class="icon">&#128200;</span>第3章 动态规划',
      keywords: '',
    },
    {
      id: 'ch4',
      label: '<span class="icon">&#128176;</span>第4章 贪心算法',
      keywords: '',
    },
    {
      id: 'ch5',
      label: '<span class="icon">&#128270;</span>第5章 回溯法',
      keywords: '',
    },
    {
      id: 'ch6',
      label: '<span class="icon">&#128256;</span>第6章 分支限界法',
      keywords: '',
    },
    {
      id: 'ch7',
      label: '<span class="icon">&#127922;</span>第7章 随机化方法',
      keywords: '',
    },
    {
      id: 'compare',
      label: '<span class="icon">&#128202;</span>算法对比总结',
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
    },
    {
      id: 'ch1',
      label: 'Ch1 软件工程导论',
      keywords: 'software engineering 产品质量',
    },
    {
      id: 'ch2',
      label: 'Ch2 软件过程',
      keywords: 'waterfall incremental reuse',
    },
    {
      id: 'ch3',
      label: 'Ch3 敏捷开发',
      keywords: 'agile XP Scrum',
    },
    {
      id: 'ch4',
      label: 'Ch4 需求工程',
      keywords: 'functional non-functional specification',
    },
    {
      id: 'ch5',
      label: 'Ch5 系统建模',
      keywords: 'use case class sequence state',
    },
    {
      id: 'ch6',
      label: 'Ch6 架构设计',
      keywords: 'layered client-server repository',
    },
    {
      id: 'ch7',
      label: 'Ch7 设计与实现',
      keywords: 'object-oriented design UML',
    },
    {
      id: 'ch8',
      label: 'Ch8 软件测试',
      keywords: 'equivalence partitions stress testing',
    },
    {
      id: 'ch9',
      label: 'Ch9 软件演化',
      keywords: 'legacy maintenance evolution',
    },
    {
      id: 'ch22',
      label: 'Ch22 项目管理',
      keywords: 'risk people teamwork',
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
      ],
    },
    {
      id: 'intro',
      label: '第 1 章 绪论与数据模型',
      keywords: '数据模型三要素 三级模式 两级映像 数据独立性',
      children: [
        {
          id: 'data-model-elements',
          label: '数据模型三要素与数据建模两步',
        },
        {
          id: 'three-schema-independence',
          label: '三级模式结构与两级数据独立性',
        },
      ],
    },
    {
      id: 'relational',
      label: '第 2 章 关系模型与关系代数',
      keywords: '候选码 外码 关系代数 自然连接 除法 SPJ 习题2第6题',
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
          label: 'SPJ 数据库 · 习题 2 第 6 题（录音原题）',
        },
      ],
    },
    {
      id: 'sql',
      label: '第 3 章 关系数据库标准语言 SQL',
      keywords: 'SELECT GROUP BY HAVING 外连接 NOT EXISTS 视图 习题3第5题',
      children: [
        {
          id: 'db-sql-templates',
          label: '查询语句的五个高频模板',
        },
        {
          id: 'db-view',
          label: '视图：虚表特征与可更新性',
        },
      ],
    },
    {
      id: 'security',
      label: '第 4 章 数据库安全性',
      keywords: 'GRANT REVOKE CASCADE 角色 DAC MAC 审计',
      children: [
        {
          id: 'db-security-matrix',
          label: '授权语法与 DAC / MAC / 角色',
        },
      ],
    },
    {
      id: 'integrity',
      label: '第 5 章 数据库完整性',
      keywords: '实体完整性 参照完整性 CHECK 违约处理 触发器 BEFORE AFTER',
      children: [
        {
          id: 'db-integrity-rules',
          label: '三类完整性与违约处理',
        },
        {
          id: 'referential-actions',
          label: '参照完整性：4 种可能破坏的情况与违约处理',
        },
        {
          id: 'db-trigger',
          label: '触发器：ECA 规则与 BEFORE / AFTER',
        },
      ],
    },
    {
      id: 'theory',
      label: '第 6 章 关系数据理论',
      keywords: '函数依赖 候选码 闭包 最小依赖集 2NF 3NF BCNF 4NF',
      children: [
        {
          id: 'normal-forms',
          label: '范式层次与判定标准',
        },
        {
          id: 'armstrong-closure',
          label: 'Armstrong 公理系统与属性闭包',
        },
        {
          id: 'db-mincover',
          label: '最小依赖集三条件与极小化过程',
        },
        {
          id: 'schema-decomposition',
          label: '模式分解的三种等价准则',
        },
      ],
    },
    {
      id: 'design',
      label: '第 7 章 数据库设计',
      keywords: '六阶段 E-R 图 三类冲突 属性冲突 命名冲突 结构冲突 关系模型转换',
      children: [
        {
          id: 'design-phases',
          label: '数据库设计六阶段与各级模式',
        },
        {
          id: 'db-conflict',
          label: '分 E-R 图合并的三类冲突（录音点名的小题）',
        },
        {
          id: 'db-er-mapping',
          label: 'E-R 图向关系模型的转换规则',
        },
      ],
    },
    {
      id: 'programming',
      label: '第 8 章 数据库编程',
      keywords: '游标 存储过程 存储函数 JDBC CallableStatement 习题8第2题',
      children: [
        {
          id: 'plsql-blocks',
          label: '过程化 SQL 块结构与流程控制',
        },
        {
          id: 'db-cursor',
          label: '游标四步（录音点名）',
        },
        {
          id: 'db-procedure',
          label: '存储过程与存储函数',
        },
        {
          id: 'db-jdbc',
          label: 'JDBC 常用类与工作流程',
        },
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
          label: 'E-R 图 → 关系模型',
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
      id: 'foundations',
      label: '学习任务、数据与模型选择',
    },
    {
      id: 'optimization',
      label: '线性模型、回归与优化',
    },
    {
      id: 'neighbors',
      label: 'K 近邻与推荐系统',
    },
    {
      id: 'networks',
      label: '感知机、神经网络与反向传播',
    },
    {
      id: 'cnn',
      label: '深度学习与卷积神经网络',
    },
  ],
}
