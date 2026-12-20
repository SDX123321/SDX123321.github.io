# 数字图像处理｜课堂录播笔记

2026–2027 学年第一学期 · 录播清单截至 2026-12-03

已整理 20/24 节 · 已转写 20 节 · 已提取音频 24 节

时间戳从单节录播起点计算。笔记依据语音转写整理，术语、公式和教师强调可按时间点回看。

## 2026-09-08 08:00–08:45 · 图像复原、增强、重建与拼接

### 知识点简释

- **图像增强与复原 · Image Enhancement and Restoration** · 增强针对使用目的改善视觉效果，复原根据退化模型估计原图，例如用模糊核描述运动模糊再做受约束反卷积。

  Enhancement improves an image for a particular viewing or analysis task. Restoration estimates the original image from a degradation model, such as a blur kernel and additive noise.
- **重建与拼接 · Image Reconstruction and Stitching** · 重建从投影或多次测量估计原始结构。拼接先配准有重叠的图像，再融合以减少接缝。

  Reconstruction estimates an image or structure from projections or other measurements. Stitching registers overlapping images, warps them to a shared coordinate system, and blends the seams.

### 重点掌握

- `00:01:39` 用运动模糊例子说明图像复原为何需要描述图像退化过程。
- `00:02:28` 区分以改善特定视觉效果为目标的增强和针对退化过程的复原。
- `00:03:35` 比较从观测数据重建图像与从多视图恢复三维结构这两种重建任务。
- `00:38:25` 说明全景拼接为什么需要邻接图像有足够重叠，并解释配准和边界融合各自的作用。

### 回看标注

- `00:19:10` **例题或操作** · 回看遥感、医学与工业应用，判断每个案例的处理对象和目标。
- `00:38:25` **回看板书或课件** · 对照拼接案例，找出图像重叠区域及需要消除的接缝。

## 2026-09-08 08:50–09:35 · 图像的采样、量化与存储

### 知识点简释

- **采样与量化 · Sampling and Quantization** · 采样把连续位置变成离散网格，量化把每个采样值映射到有限灰度级。两者分别影响空间细节和灰度精度。

  Sampling selects locations on a discrete spatial grid. Quantization maps the measured intensities to a finite set of levels. Grid density affects spatial detail, while the number of levels determines intensity precision.
- **未压缩图像存储 · Uncompressed Image Storage** · 忽略文件头和行填充时，数据位数约为宽×高×通道数×每通道位深。压缩后大小还取决于内容和编码方式。

  Multiply width, height, channel count, and bits per channel to obtain the uncompressed pixel data size in bits. File headers, row padding, and compression change the actual file size.

### 重点掌握

- `00:20:25` 把连续图像看作位置的函数，说明数字化需要同时离散空间坐标和幅值。
- `00:26:47` 识别二维网格采样，并说明采样点间距如何影响能保留的细节。
- `00:40:10` 解释量化如何把连续幅值归到有限灰度级。
- `00:45:22` 由每像素位数 q 求最大灰度级数 2^q。
- `00:45:50` 计算无压缩单通道图像的数据量 m×n×q 比特，并换算字节。

### 回看标注

- `00:26:47` **回看板书或课件** · 回看教材的采样网格示意，标出两个方向上的离散间隔。
- `00:45:50` **例题或操作** · 重算图像文件数据量例题，分清位数、字节数和灰度级数。

## 2026-09-15 08:00–08:45 · 图像采样、灰度量化与视觉感知

### 知识点简释

- **采样混叠 · Sampling Aliasing** · 采样过疏时，超出可表示带宽的高频会折叠成低频，产生锯齿或摩尔纹。降采样前可先低通滤波。

  Undersampling folds frequency components above the Nyquist limit into lower frequencies, producing artifacts such as moiré patterns. Apply a low-pass filter before downsampling.
- **灰度级与分辨率 · Gray Levels and Resolution** · 每像素 b 位可编码 2ᵇ 个灰度级。像素网格决定位置采样密度，位深决定每个位置可区分的亮度档位。

  A grayscale image with b bits per pixel can encode 2ᵇ gray levels. Spatial resolution depends on the sampling grid, while intensity resolution depends on bit depth.

### 重点掌握

- `00:01:12` 区分对图像位置做离散化的采样和对像素幅值做离散化的量化。
- `00:01:56` 根据量化位深 b 计算 2ᵇ 个灰度级，并区分像素网格大小与灰度级数。
- `00:09:39` 从下采样和降低量化级数的示例判断网格细节损失及灰度分层各由什么引起。
- `00:12:32` 比较二值图与灰度图的每像素位数和可表示的灰度层次。
- `00:27:28` 说明光的刺激和视觉系统响应为何与颜色感知有关。

### 回看标注

- `00:07:15` **例题或操作** · 对照不同下采样比例的示例辨认何时开始出现明显的块状与细节损失。
- `00:18:32` **易错提醒** · 检查参数表中的采样分辨率和量化级数分别描述哪一维离散化。

## 2026-09-15 08:50–09:35 · 视觉感受野与颜色模型

### 知识点简释

- **感受野 · Receptive Field** · 刺激能影响某个视觉神经元响应的区域称为感受野。卷积的局部窗口可用作理解空间局部响应的类比。

  A receptive field is the region in which a stimulus can affect a visual neuron’s response. A local filter window offers an analogy, and center–surround weights illustrate sensitivity to local contrast.
- **视锥、视杆与三刺激表示 · Cones, Rods, and Tristimulus Representation** · 视锥参与明视觉和颜色感知，视杆在弱光下更敏感。三刺激表示利用三种独立分量描述多数普通观察条件下的配色。

  Cones support color vision and vision in bright light. Rods are more sensitive in dim light. Three tristimulus values describe a color match for a specified observer under defined viewing conditions.

### 重点掌握

- `00:15:52` 解释局部感受野的含义，并用窗口覆盖图像的范围类比卷积层中的局部连接。
- `00:24:01` 区分视锥和视杆的主要作用，并说明人类颜色感知和三通道颜色表示之间的关系。
- `00:31:44` 区分按色调、饱和度和强度描述颜色的模型与面向显示或印刷的颜色模型。
- `00:35:34` 利用 RGB 颜色立方体理解青、品红和黄的对应关系，并比较加色与减色的应用。
- `00:39:21` 识别 Lab 的亮度与色彩分量，并说明其与设备相关的 RGB 或 CMYK 表示的差异。

### 回看标注

- `00:35:34` **易错提醒** · 回看颜色立方体的顶点，核对青、品红、黄分别是哪一种 RGB 原色的补色。
- `00:43:15` **例题或操作** · 复做课堂颜色空间转换示例，检查输入通道取值和输出分量顺序。

## 2026-09-22 08:00–08:45 · 灰度变换

### 知识点简释

- **点运算与对比度拉伸 · Point Operations and Contrast Stretching** · 每个输出像素只依赖该位置的输入灰度。把窄输入区间线性映射到更宽区间，可增大区间内的灰度差。

  In a point operation, each output pixel depends only on the input pixel at the same position. Contrast stretching maps a narrow intensity interval onto a wider output interval, often clipping values outside it.
- **伽马变换 · Gamma Transformation** · 对归一化灰度用 s = rᵞ 做非线性映射。γ 小于 1 时，0 到 1 之间的灰度通常被抬亮。

  Apply the power-law mapping s = rᵞ to a normalized intensity r. For 0 < r < 1, a gamma below 1 brightens the intensity and a gamma above 1 darkens it.

### 重点掌握

- `00:10:54` 灰度变换分为直接灰度变换和直方图修正。直接灰度变换包括灰度线性变换、分段线性变换和非线性变换；直方图修正包括直方图均衡化和直方图规定化。
- `00:12:05` 灰度线性变换的公式为S = T(R) = (D - C)/(B - A) * (R - A) + C，其中A、B是原始灰度范围，C、D是目标灰度范围。
- `00:17:47` 灰度线性变换可以扩大图像的动态范围，增强对比度。
- `00:22:09` 灰度线性变换的斜率大于1时，对比度增强；斜率等于1时，无变化；斜率小于1时，对比度降低。
- `00:30:03` 分段线性变换用于增强感兴趣区域的对比度，同时抑制不感兴趣区域的对比度。

### 回看标注

- `00:10:54` **回看板书或课件** · 回看灰度变换的分类和公式推导。注意灰度线性变换的公式S = (D - C)/(B - A) * (R - A) + C。注意斜率与对比度的关系。回看分段线性变换的示例。回看直方图均衡化的原理。回看非线性变换的典型函数及其应用。回看灰度变换的动态范围概念。回看灰度变换的实例演示。回看分段线性变换的公式推导。回看灰度变换的

## 2026-09-22 08:50–09:35 · 灰度直方图与图像分布分析

### 知识点简释

- **归一化直方图 · Normalized Histogram** · 设灰度 k 的计数为 nₖ，总像素数为 N，则 pₖ = nₖ/N。它近似表示随机取一个像素得到该灰度的概率。

  Divide the count nₖ at gray level k by the total pixel count N. The result pₖ = nₖ/N is the empirical probability of sampling that gray level.
- **直方图的读法 · Interpreting an Image Histogram** · 集中在低灰度通常表示画面偏暗。分布窄意味着整体灰度差小。直方图不保存像素位置，相同直方图可以对应完全不同的图像。

  A peak at low intensities often indicates a dark image, and a narrow spread suggests limited global contrast. The histogram records counts and discards pixel locations.

### 重点掌握

- `00:23:35` 从直方图中判断灰度集中在哪些区间，并结合图像比较明暗与对比度。
- `00:33:44` 解释归一化直方图如何由某一灰度的像素计数除以图像总像素数得到。
- `00:37:19` 说明为什么不同图像可以拥有相同直方图，并指出直方图没有保存像素的空间位置。
- `00:43:21` 用计数数组和双重循环计算灰度直方图。

### 回看标注

- `00:37:19` **例题或操作** · 对照课件的两张例图，找出灰度统计相同但空间布局不同的部分。
- `00:44:19` **例题或操作** · 核对计数数组的索引和内容，并验证计数和等于总像素数。

## 2026-10-06 08:00–08:45 · 色彩模型与图像类型

### 知识点简释

- **RGB、CMYK 与 Lab · RGB, CMYK, and CIELAB Color Models** · RGB 用光的加色混合表示颜色，CMYK 面向油墨印刷的减色过程。Lab 把明度 L* 与两条色度轴 a*、b* 分开。

  RGB describes additive light mixing, and CMYK models subtractive color printing with inks. CIELAB separates lightness L* from the green–red and blue–yellow color axes a* and b*.
- **亮度与色差信号 · Luma and Color-Difference Signals** · YUV 类模型把亮度相关分量 Y 和色差分量 U、V 分开，许多图像与视频编码可对色度采用较低采样率。

  YUV-type representations separate a brightness-related luma component Y from two color-difference components. Chroma subsampling reduces the amount of color data, with losses most visible around fine colored edges.

### 重点掌握

- `00:01:28` RGB是加色模型，CMYK是减色模型，Lab是全空间色彩模型
- `00:02:48` YUV色彩模型中Y代表光照信号，U和V代表色差信号
- `00:04:09` YCbCr模型由亮度Y和色差Cb、Cr构成，用于彩色图像压缩，权重分配考虑RGB在视觉感受中的重要性
- `00:05:27` 颜色变换公式：g(x,y) = T(f(x,y))，其中f(x,y)为输入图像，g(x,y)为输出图像，T为空域变换
- `00:08:07` 空域变换操作在图像空间域上进行，不涉及频率变换

### 回看标注

- `00:01:58` **回看板书或课件** · Lab模型在理论研究中应用较多，可表示所有颜色空间中的颜色信息。回看教材第25页，了解不同色彩模型的转换公式。注意：YUV和YCbCr的转换矩阵不同，YCbCr有权重调整。在实际应用中，YCbCr用于彩色图像压缩。回看课件，确认转换矩阵的具体形式。注意：YCbCr的权重分配与RGB在视觉感受中的重要性相关。回看教材第2
- `00:05:51` **回看板书或课件** · 颜色变换的数学表达：g(x,y) = T(f(x,y))，其中f(x,y)为彩色图像的每个像素值向量，g(x,y)为变换后的图像。回看课件，确认变换函数T的具体形式。注意：在RGB图像中，N=3；在CMYK图像中，N=4。回看教材第27页，理解图像类型与色彩模型的关系。注意：亮度调整时，HSI模型只需修改I分量
- `00:13:04` **回看板书或课件** · 图像类型：线稿图（二值图）、灰度图、索引颜色图、真彩色图。回看教材第27页，理解每种图像类型的定义和特点。注意：灰度图用8位表示，像素值范围0-255；真彩色图每个通道8位，共24位。回看课件，确认DPI（每英寸点数）对图像质量的影响。注意：低复杂度图像降低分辨率影响小，高复杂度图像降低分辨率导致细节丢失。回看教材第2

## 2026-10-06 08:50–09:35 · 图像文件格式与增强基础

### 知识点简释

- **图像文件的结构 · Image File Structure** · 头部和元数据记录尺寸、位深或编码方式，随后存放像素或压缩码流。扩展名只是判断格式的一项线索。

  Use the file signature and header to identify the format and interpret its dimensions, bit depth, and encoding. Metadata such as orientation and color profiles can affect display.
- **常见编码 · Common Image Encoding Formats** · PNG 使用无损压缩，可保存透明度。普通 JPEG 多用于有损压缩照片。GIF 通常使用调色板，可包含多帧。

  PNG supports lossless compression and transparency. Baseline JPEG typically uses lossy compression for photographs. GIF uses a palette and can store multiple frames for animation.

### 重点掌握

- `00:01:14` 图像文件包含header（文件头）和image data（图像数据），类比书籍的封面和目录，header用于描述图像数据的类型、制造商、生产时间、版本、文件大小及压缩模式等信息
- `00:02:27` 区分 BMP、GIF、JPEG、PNG 等图像格式、AVI 媒体容器与 MP3 音频编码。
- `00:04:44` BMP文件头结构体包含图像数据类型（word）、图像大小（dword）、保留位等，用于确定图像数据的存储空间
- `00:13:35` 图像增强（Image Enhancement）指对整幅图像进行处理以适应特定应用，与图像复原（Restoration）区别在于增强时未知图像退化原因，而复原需已知退化原因
- `00:14:25` 图像增强的目的是改进视觉质量并使其更适合人类或机器分析，分为空间域方法和频率域方法（本节聚焦空间域）

### 回看标注

- `00:01:44` **回看板书或课件** · 回看教材第29页BMP文件头结构体定义，理解header中包含的文件类型、制造商、生产时间、版本、文件大小及压缩模式等信息的含义和作用（C语言结构体实现）
- `00:15:25` **回看板书或课件** · 回看图像增强章节，重点理解灰度级变换（包括线性变换、分段变换）、直方图均衡化、图像平滑（均值平滑）、图像锐化等核心概念

## 2026-10-13 08:00–08:45 · 直方图均衡化

### 知识点简释

- **直方图均衡化 · Histogram Equalization** · 由累计分布 CDF 构造单调灰度映射，把频繁出现的灰度范围拉开。常见离散写法为 sₖ = round((L−1)·CDF(rₖ))。

  Build a monotonic gray-level mapping from the normalized histogram’s cumulative distribution function (CDF). One discrete convention uses sₖ = round((L−1) × CDF(rₖ)) for L gray levels.
- **适用范围 · When to Use Histogram Equalization** · 均衡化能改善部分低对比度图像，但可能放大噪声或改变整体亮度。离散输出的直方图通常只接近均匀。

  Equalization can improve low contrast by spreading a concentrated range of gray levels. It can also amplify noise or shift overall brightness, and discrete outputs need not have a uniform histogram.

### 重点掌握

- `00:10:20` 用灰度直方图统计各灰度级的像素数，例如灰度级 1 有 5 个像素，灰度级 2 有 4 个像素。
- `00:12:19` 用累计分布构造灰度映射，使部分对比度不足的图像更易区分。
- `00:17:17` 比较连续均衡化的理论结果与离散实现，指出离散输出可能含空档或合并后的灰度级。
- `00:22:02` 若总像素数 N 在 L 个灰度级上恰好均匀，每级计数为 N/L。离散均衡化通常无法严格达到该计数。
- `00:25:13` 把归一化灰度映射到 [0,1]，并检查累计分布映射是否单调不减。

### 回看标注

- `00:10:20` **回看板书或课件** · 回看板书：直方图的离散计算方法（统计每个灰度级的像素数量）和公式推导。注意区分离散与连续图像的处理差异。
- `00:22:02` **回看板书或课件** · 回看板书：均匀分布直方图的示例（每个灰度级像素数量相等）和数字图像无法达到完全均匀分布的原因。
- `00:25:13` **回看板书或课件** · 回看板书：变换函数TR的约束条件（单调递增、输入输出灰度值在[0,1]区间）和连续图像与离散图像的处理区别。

## 2026-10-13 08:50–09:35 · 直方图均衡化

### 知识点简释

- **连续模型的推导 · Continuous Histogram Equalization Derivation** · 满足连续且严格递增等条件时，输入随机变量经过自己的累积分布变换后，在 [0,1] 上呈均匀分布。

  For a continuous intensity r with density pᵣ, use its cumulative distribution as the mapping s = T(r). Where the mapping is differentiable and invertible with positive density, ds/dr = pᵣ(r), so the change-of-variables formula gives pₛ(s) = 1 on the mapped interval.
- **离散实现 · Discrete Histogram Equalization** · 按灰度计数计算累计概率，取整得到输出灰度，再合并映射到同一灰度的计数。部分输出灰度可能没有像素。

  Accumulate normalized gray-level counts and round the mapped values to output levels. Combine the counts of all input levels mapped to the same output level. Some output levels can remain empty.

### 重点掌握

- `00:01:53` 在连续理论模型中，经过累计分布映射后输出概率密度为常数。
- `00:02:36` 比较灰度计数、归一化概率与连续概率密度，说明三者的计算或积分条件。
- `00:04:13` 在可微单调映射下，从概率质量守恒写出 pₛ(s)ds=pᵣ(r)dr。

### 回看标注

- `00:01:53` **回看板书或课件** · 回看连续均衡化推导，再用离散例子检查取整造成的灰度合并或空档。
- `00:21:00` **例题或操作** · 离散直方图均衡化的具体步骤（计算直方图、累积概率密度函数、灰度级映射）
- `00:27:30` **例题或操作** · 回看灰度映射 sₖ=⌊(L−1)·CDF(rₖ)+0.5⌋，分清累计概率和映射后的整数灰度。

## 2026-10-20 08:00–08:45 · 直方图均衡化、匹配与空间频率

### 知识点简释

- **直方图规定化 · Histogram Specification (Histogram Matching)** · 先算源和目标的累计分布，再给每个源灰度选累计概率最接近的目标灰度。目标分布可以强调需要保留的亮度范围。

  Compute the source and target cumulative distributions. Map each source gray level to a target level using a stated matching rule, such as choosing the closest cumulative probability.
- **灰度分布与空间频率 · Intensity Distribution and Spatial Frequency** · 直方图统计灰度出现的次数。空间频率描述灰度随位置变化的快慢，所以直方图相同的图像可以有不同频谱。

  An intensity histogram counts occurrences of each gray level. Spatial frequency describes how rapidly intensity changes across the image. Large blocks and a checkerboard can share a histogram while having different spectra.

### 重点掌握

- `00:04:45` 用 sₖ = ⌊(L−1)·CDF(rₖ)+0.5⌋ 计算离散灰度映射，其中 L 为灰度级数。
- `00:06:00` 取整公式的作用是将非整数灰度值转换为整数，因为离散数字图像的灰度值必须是整数
- `00:07:01` 从归一化直方图累加得到累积分布函数 CDF，再将它缩放到输出灰度级范围。
- `00:25:26` 按灰度映射合并各输入灰度的像素计数，解释输出直方图为何可能有空灰度级。
- `00:33:37` 说明直方图规定化如何用源图和目标分布的累积概率匹配对应灰度。
- `00:37:23` 从图像灰度随空间位置变化的快慢，识别低频区域与边缘等高频结构。

### 回看标注

- `00:04:45` **回看板书或课件** · 用板书的 8 灰度级例题重算累积分布、取整和输出映射，并核对各列的含义。
- `00:28:08` **回看板书或课件** · 回看教材第 66 页讨论的灰度级合并现象，核对为什么离散均衡化只能近似均匀分布。

## 2026-10-20 08:50–09:35 · 空间滤波中的模板卷积与相关

### 知识点简释

- **卷积与相关 · Convolution and Correlation** · 相关用原模板在邻域加权求和。卷积先把模板旋转 180° 再滑动，中心对称核在两种运算中给出相同结果。

  Correlation applies the kernel in its original orientation. Convolution rotates the kernel by 180 degrees before applying it. A centrally symmetric kernel gives the same result in both operations.
- **边界处理 · Boundary Handling** · 模板超出图像时可补零、镜像或复制边界。选择会影响边缘附近的响应。

  Use zero padding, reflection, or edge replication when a filter extends beyond the image. With a mean filter, zero padding darkens the border of a uniform nonzero image, while reflection and replication preserve the constant value.

### 重点掌握

- `00:00:30` 高频信号：图像中像素灰度值剧烈变化的部分（如边缘、噪声点）；低频信号：图像中像素灰度值平缓变化的部分
- `00:01:56` 模板卷积（Template Convolution）：通过模板（滤波器）对图像进行加权求和运算，本质是线性滤波；模板尺寸通常为奇数（3×3、5×5等），以保证有明确的中心像素
- `00:03:12` 卷积与相关运算的区别：卷积需将模板翻转180度后与图像相乘求和；相关直接对齐模板与图像对应位置求和；神经网络中的卷积实际执行的是相关运算
- `00:04:27` 用各系数配合相应邻域像素求加权和。解释平滑模板中的权重与拉普拉斯模板中的差分系数为何有不同作用。
- `00:34:10` 说明滤波结果超出像素取值范围时，如何按任务选择缩放、归一化或截断。

### 回看标注

- `00:08:28` **回看板书或课件** · 模板尺寸越大，计算量越大（3×3模板需9次乘法+8次加法，5×5模板计算量显著增加）；需注意边界问题（padding处理）和结果归一化（避免超出灰度范围）
- `00:22:16` **回看板书或课件** · 卷积神经网络中的卷积实际执行相关运算（不翻转模板），但传统数字图像处理中的卷积需翻转模板
- `00:28:22` **回看板书或课件** · 复查 ReLU 与 sigmoid 的输出范围。ReLU 只截断负半轴，正值仍可超出图像灰度上限。

## 2026-11-10 08:00–08:45 · 图像平滑与中值滤波

### 知识点简释

- **均值滤波 · Mean Filtering (Box Filtering)** · 以邻域平均代替中心像素，能降低随机波动，但容易模糊边缘。等权方窗可拆成水平和垂直的一维平均。

  Replace each pixel with the average of its neighborhood. This reduces local fluctuations and can blur edges. A uniform square kernel is separable into horizontal and vertical one-dimensional averages.
- **中值滤波 · Median Filtering** · 用邻域的中位数替换中心像素。孤立极亮或极暗值通常不会决定输出，因此适合抑制椒盐噪声。

  Replace each pixel with the median of its neighborhood. This reduces isolated salt-and-pepper noise. A window that is too large can also remove thin structures.

### 重点掌握

- `00:12:56` 卷积运算的优化方法：拆矩阵（可分离卷积、重参数化、无限注意力等）
- `00:14:15` 领域平均法（均值滤波）：模板内像素值求平均作为中心像素输出，系数和为1，低通滤波器
- `00:23:24` 低通滤波（low pass filtering）：保留低频信号，抑制高频信号；高频信号（如噪声）被滤除
- `00:26:09` 中值滤波：非线性滤波，对模板内像素值排序取中位数替代中心像素，保留边界

### 回看标注

- `00:20:22` **易错提醒** · 领域平均法（均值滤波）会引入模糊，尤其影响边界和纹理细节；模板越大，模糊程度越高（低通滤波效果）
- `00:26:37` **回看板书或课件** · 中值滤波模板必须为奇数个元素，否则无唯一中位数；模板形状可为任意，但需满足奇数个元素
- `00:34:03` **易错提醒** · 中值滤波适用于低噪声场景，高噪声时可能误滤有效信号（需结合噪声比例判断）

## 2026-11-10 08:50–09:35 · 图像边缘检测与梯度计算

### 知识点简释

- **梯度幅值与方向 · Gradient Magnitude and Direction** · 由两个方向的差分得到 Gₓ 和 Gᵧ。幅值估计灰度变化强度，梯度方向通常指向边缘的法线。

  Estimate horizontal and vertical derivatives Gₓ and Gᵧ. The magnitude √(Gₓ²+Gᵧ²) measures the strength of change. The direction atan2(Gᵧ,Gₓ) is normal to a locally smooth edge.
- **Sobel 算子 · Sobel Operator** · 两个 3×3 模板分别计算横向和纵向差分，并在正交方向做加权平滑，再用幅值和阈值找边缘候选。

  Use two 3×3 kernels to estimate derivatives along the two axes. Each kernel differences along one axis and smooths along the other. Keep the signed responses until computing the gradient magnitude.

### 重点掌握

- `00:04:50` 中值滤波与均值滤波对含亮条带图像的处理差异：中值滤波能有效去除亮条带（255）而保持周围灰度值，均值滤波可能导致亮条带更突出
- `00:09:01` 马赫带效应：对比度接近的目标在背景影响下，人眼会感知亮度差异（如灰色区域在纯白/纯黑背景中显得更亮/暗）
- `00:10:34` 边缘定义：图像灰度值发生剧烈突变的区域，一阶导数较大的像素位置（梯度幅度大）
- `00:12:02` 图像锐化目的：提升模糊图像清晰度，突出边缘和轮廓，但会放大噪声，需先降噪再锐化

### 回看标注

- `00:04:50` **回看板书或课件** · 回看中值滤波与均值滤波的处理结果对比（书73页图）：中值滤波保留周围灰度，均值滤波可能使亮条带更明显。实验验证：用均值滤波处理含255亮条带图像，观察结果差异。注意：考试中若不确定，可尝试两种滤波并选择效果更优的。注意：255代表图像最亮值。注意：图像中亮条带通常由高灰度值（如255）构成。注意：中值滤波模板大小影响去
- `00:10:34` **回看板书或课件** · 回看边缘定义的几何解释：灰度曲面（三维坐标系中Z=灰度值）上，一阶导数较大的区域即为边缘。注意：边缘是灰度突变处，非人眼视觉感知的直接结果。注意：梯度幅度（√(gx²+gy²)）衡量灰度变化剧烈程度，梯度方向角（arctan(gy/gx)）表示变化方向。注意：离散图像中梯度简化为相邻像素灰度差的绝对值（|Z2-Z1|）
- `00:12:54` **回看板书或课件** · 回看图像锐化流程：先降噪→再锐化（高通滤波）。注意：锐化在空间域或频率域实现，空间域高通滤波用于突出边缘。注意：锐化会放大噪声，需先降噪。注意：边缘检测是锐化的一部分，但锐化需将边缘增强后回放原图。注意：图像锐化公式：高通滤波（消除低频分量，保留高频分量）

## 2026-11-17 08:00–08:45 · 空间域锐化、伪彩色与几何变换

### 知识点简释

- **拉普拉斯锐化 · Laplacian Sharpening** · 用二阶差分突出变化区域。把拉普拉斯响应加回还是减回原图，取决于所用模板中心系数的符号。

  Use a second spatial derivative to emphasize rapid intensity changes. With a negative center coefficient, subtract a scaled Laplacian response from the original. Reverse the sign for the opposite kernel convention.
- **伪彩色 · Pseudocolor** · 按灰度查色表或用分段函数得到颜色，便于区分温度、高度等标量区间。原始测量仍是一个通道。

  Map a single-channel measurement to colors using a lookup table or piecewise mapping. A labeled color scale helps readers interpret scalar values such as temperature or elevation.

### 重点掌握

- `00:06:43` 用相邻像素差分近似两个方向的一阶导数，再组合两个分量估计梯度幅值。
- `00:18:33` 从两个方向的二阶差分推导拉普拉斯模板，并解释它如何响应灰度的局部变化。
- `00:31:39` 解释反锐化掩蔽的步骤，从原图减去平滑图得到细节分量，再按权重加回原图。
- `00:42:49` 说明伪彩色如何用灰度到红、绿、蓝三个通道的映射生成彩色图像。
- `00:43:40` 识别缩放、平移、旋转、镜像、错切和透视变换，并说明图像变换要落到离散像素网格上。

### 回看标注

- `00:12:50` **易错提醒** · 回看差分模板的像素间距，核对跨两格取差时分母为何是 2。
- `00:25:39` **例题或操作** · 沿板书把相邻的两个一阶差分相减，核对二阶差分的系数。
- `00:44:29` **回看板书或课件** · 比较几何变换里的连续位置与图像的离散像素位置。

## 2026-11-17 08:50–09:35 · 几何变换与图像处理基础

### 知识点简释

- **二维仿射矩阵 · 2D Affine Transformation Matrix** · 列向量约定下，3×3 矩阵左上角的 2×2 块描述线性部分，末列前两项给平移，末行为 (0,0,1)。

  With homogeneous column vectors, the upper-left 2×2 block describes the linear transform and the first two entries of the last column give the translation. The bottom row is (0, 0, 1).
- **逆向映射与插值 · Inverse Mapping and Interpolation** · 枚举输出像素，用逆矩阵求其输入坐标，再用最近邻或双线性插值取值，可避免正向逐点写入留下的空洞。

  For each output pixel, apply the inverse transform to locate its source coordinate, then sample by interpolation. Nearest-neighbor sampling preserves label IDs, while bilinear interpolation blends four nearby intensities.

### 重点掌握

- `00:01:47` 其次坐标系：在二维中，将点表示为(x, y, 1)；在三维中，将点表示为(x, y, z, 1)。其次坐标系的几何意义是允许在不同平面上进行变换，且在矩阵变换中简化计算。
- `00:02:57` 在列向量约定下，矩阵 [a,b,tₓ; c,d,tᵧ; 0,0,1] 的末列前两项是平移，左上 2×2 块描述旋转、缩放、反射或错切等线性变换。
- `00:13:31` 缩放变换：通过矩阵[ [FX, 0, 0], [0, FY, 0], [0, 0, 1] ]实现，新坐标为(X' = FX * X, Y' = FY * Y)。缩放比例由FX和FY决定，FX > 1表示放大，FX < 1表示缩小。
- `00:18:52` 图像缩放的插值方法：图像缩放后，新坐标可能非整数，需通过反向映射（backward mapping）从原图中插值。常用方法包括最近邻插值（取最接近像素的灰度值）和双线性插值（计算比例差并加权平均）。

### 回看标注

- `00:02:30` **回看板书或课件** · 回看板书：其次坐标系的几何意义及变换矩阵的推导过程。注意：其次坐标系在二维中为(x, y, 1)，三维中为(x, y, z, 1)。变换矩阵T的结构及其各元素的物理意义。
- `00:18:52` **例题或操作** · 回看操作：图像缩放后，新坐标非整数时，使用反向映射（backward mapping）从原图中插值。重点理解最近邻插值和双线性插值的计算过程。
- `00:21:44` **例题或操作** · 回看操作：双线性插值的计算方法：根据新坐标与原图坐标的比例差，加权平均相邻像素的灰度值。注意：双线性插值效果优于最近邻和平均插值。

## 2026-11-24 08:00–08:45 · 频率域图像处理基础

### 知识点简释

- **空间频率 · Spatial Frequency** · 慢变背景多对应低频。边界、细纹理及噪声常含高频，不能只凭频率大小就判断成分是否有用。

  Slow intensity variations contribute mainly low frequencies. Edges, fine textures, and noise can all contribute high frequencies. Removing high frequencies therefore removes some image detail as well.
- **幅度与相位 · Fourier Magnitude and Phase** · 二维傅里叶系数是复数，幅度反映相应频率的强弱，相位关系保留大量结构和位置信息。

  Magnitude measures the strength of a Fourier component. Phase records relative alignment and carries spatial information. A circular shift leaves the magnitude unchanged and adds a linear phase term.

### 重点掌握

- `00:06:46` 频率是指将空间域图像像素的灰度值表示成随位置变化的空间频率，并以频谱形式表示图像信息分布特征的一种方式。
- `00:08:30` 傅里叶基函数在所用内积下相互正交。正交性并不意味着实际图像的频率系数在统计上独立。
- `00:10:00` 频域处理后需逆变换回空域，因人眼难以直接理解频域图像，但频域处理可显著减少计算量并提升图像处理效率。

### 回看标注

- `00:12:23` **例题或操作** · 任何连续周期信号均可由不同频率的正弦/余弦波叠加表示（傅里叶理论基础）。
- `00:16:44` **易错提醒** · 正弦波的振幅（A）表示波峰/波谷到X轴的距离，相位（φ）用角度表示初始零点位置。
- `00:22:48` **回看板书或课件** · 频率定义为单位时间内波振动的次数，是周期性信号的核心特征。

## 2026-11-24 08:50–09:35 · 傅里叶级数与复指数形式

### 知识点简释

- **傅里叶级数 · Fourier Series** · 以基波频率及整数倍谐波表示周期信号。复指数形式把正弦和余弦合写为正、负频率的复系数。

  Represent a periodic signal as a sum of components at integer multiples of its fundamental frequency. The zero-frequency coefficient gives the mean, and real signals have conjugate coefficients at opposite frequencies.
- **傅里叶变换与 DFT · Fourier Transform and Discrete Fourier Transform (DFT)** · 连续时间或空间的傅里叶变换可使用连续频率。有限采样序列的 DFT 则在离散频点上给出频谱。

  The continuous Fourier transform represents a signal over continuous frequency. A DFT computes coefficients at discrete frequency bins for a finite sequence of samples. Finite-window sampling can produce spectral leakage.

### 重点掌握

- `00:01:19` 解释傅里叶级数如何用基波和各次谐波表示满足相应条件的周期信号，能指出常数项及正弦、余弦系数。
- `00:02:15` 比较级数中的离散谐波与变换中的连续频率，说明用频域表示信号时观察的量发生了什么变化。
- `00:09:29` 写出欧拉公式 e^{jθ} = cosθ + j sinθ，并解释复指数形式怎样统一正弦和余弦系数的表示。
- `00:17:23` 用欧拉公式把三角级数改写成复指数级数，区分零频项、正频率项和负频率项。

### 回看标注

- `00:01:19` **回看板书或课件** · 在课件的三角级数式上分别标出直流项、正弦项、余弦项和谐波序号。
- `00:09:29` **回看板书或课件** · 复平面上乘 i 对应逆时针转 90°，乘 −1 对应转 180°。用单位圆核对两个操作。

## 2026-12-01 08:00–08:45 · 傅里叶变换与频域滤波

### 知识点简释

- **二维 DFT · Two-Dimensional Discrete Fourier Transform (2D DFT)** · 将 M×N 图像投影到横向和纵向频率组合的复指数基上。二维变换可先对行做一维 DFT，再对列做一维 DFT。

  Project an image onto complex exponentials spanning the two spatial axes. The transform is separable, so it can be computed with one-dimensional transforms along rows and columns. The unnormalized DC coefficient is the sum of all pixels.
- **频域滤波 · Frequency-Domain Filtering** · 把图像变换为频谱，与滤波器频率响应逐点相乘后逆变换。用有限大小 DFT 实现线性卷积时要考虑补零。

  Multiply the image spectrum F by the filter response H point by point, then take the inverse transform. Pad sufficiently to implement linear convolution with a DFT and keep the spectrum and filter in the same coordinate convention.

### 重点掌握

- `00:02:19` 离散傅里叶变换公式：FUV = Σ_{x=0}^{M-1} Σ_{y=0}^{N-1} FXY * e^{-j2π(ux/M + vy/N)}，其中M和N为图像水平和垂直像素数
- `00:14:34` 欧拉公式计算：e^{-jπk} = (-1)^k，其中k为整数，k为偶数时结果为1，k为奇数时结果为-1
- `00:20:06` 频域滤波步骤：1) 计算DFT；2) 用滤波函数HUV乘以FUV；3) 执行IDFT得到处理后的图像

### 回看标注

- `00:02:46` **回看板书或课件** · 傅里叶变换系数M和N：M和N分别表示X方向和Y方向的像素个数，影响离散傅里叶变换的归一化因子（可忽略）
- `00:13:06` **例题或操作** · 欧拉公式的应用：e^{-j2πk} = cos(2πk) - j sin(2πk) = 1（k为整数）
- `00:22:54` **回看板书或课件** · 频谱图平移：将傅里叶变换后的频谱中心移至坐标原点，便于观察和处理低频信号

## 2026-12-01 08:50–09:35 · 频域滤波、连通性与灰度阈值分割

### 知识点简释

- **低通、高通、带通与带阻 · Low-Pass, High-Pass, Band-Pass, and Band-Stop Filters** · 以中心化频谱为例，低通保留中心附近，高通抑制中心附近，带通保留一段半径范围，带阻抑制指定范围。

  In a centered spectrum, low-pass filters retain frequencies near the origin and high-pass filters suppress them. Band-pass filters retain a specified frequency range, while band-stop filters suppress it.
- **阈值与连通性 · Thresholding and Pixel Connectivity** · 阈值先把像素分为前景和背景，再按四邻域或八邻域划分前景连通分量。对角接触在两种邻域下结论不同。

  Thresholding assigns pixels to foreground or background. Connected-component labeling then groups adjacent foreground pixels. Two pixels touching only at a corner are connected under 8-connectivity and disconnected under 4-connectivity.

### 重点掌握

- `00:01:34` 能解释高通滤波抑制低频并保留高频，用示例说明为什么图像边缘在高通结果中较明显。
- `00:04:32` 能在中心化频谱的掩模上指出带通和带阻的作用范围。带通保留给定频带，带阻抑制同一类指定频带。
- `00:15:24` 描述从预处理到分割、再到识别或建模的基本流程，说明为何会先平滑并去除噪声。
- `00:16:30` 把图像分割描述为对整个图像区域的划分，结合 4 连通和 8 连通判断一组像素能否形成连通区域。
- `00:18:24` 区分基于相似性的区域分割和基于不连续性的边界分割，并能在图中分别指出区域内部和灰度突变处。
- `00:31:31` 能读灰度直方图，解释双峰时怎样考虑选择阈值，以及多个灰度簇时何时需要多个阈值。

### 回看标注

- `00:02:02` **例题或操作** · 回看青蛙图的频域掩模与输出边缘，给图上的低频区、高频区和边界分别做标记。
- `00:03:52` **例题或操作** · 老师让同学从掩模图和公式推导带通含义。标出内外截止位置，再画出带阻掩模的保留区域。
- `00:17:49` **易错提醒** · 对角相邻示例用来区分 4 连通和 8 连通。先写清采用的邻域，再判断是否属于同一连通区域。
- `00:19:15` **例题或操作** · 回看裙子与鹿之间的灰度突变，用同一幅图标出区域内相似和边界处不连续。
- `00:34:10` **回看板书或课件** · 对照细胞图、灰度直方图和阈值结果，检查背景、细胞内部和边缘各落在哪一侧。

## 录播缺口与整理状态

- 2026-10-27 08:00–08:45 · 音轨未识别出可用课堂语音
- 2026-10-27 08:50–09:35 · 音轨未识别出可用课堂语音
- 2026-11-03 08:00–08:45 · 音轨未识别出可用课堂语音
- 2026-11-03 08:50–09:35 · 音轨未识别出可用课堂语音
