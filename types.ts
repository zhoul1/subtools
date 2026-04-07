/**
 * 支持的代理协议枚举
 */
export enum Protocol {
  HYSTERIA2 = 'hysteria2',
  VLESS = 'vless',
  TROJAN = 'trojan',
  VMESS = 'vmess',
  SHADOWSOCKS = 'shadowsocks',
  UNKNOWN = 'unknown',
}

/**
 * 节点配置接口
 * 定义了单个代理节点的所有必要属性
 */
export interface NodeConfig {
  id: string;             // 唯一标识符，通常基于节点信息的哈希生成
  originalUrl: string;    // 原始导入的链接字符串
  protocol: Protocol;     // 协议类型
  name: string;           // 节点名称（别名）
  host: string;           // 服务器地址（IP 或域名）
  port: number;           // 端口号
  auth: string;           // 认证信息（密码、UUID 等）
  sni?: string;           // TLS SNI (Server Name Indication)
  insecure?: boolean;     // 是否允许不安全连接（跳过证书验证）
  group: string;          // 分组/地区信息
  status: 'active' | 'disabled' | 'error'; // 节点状态
  latency?: number;       // 延迟（毫秒），-1 表示超时
  addedAt: number;        // 导入时间戳
  lastChecked?: number;   // 最后一次测速时间戳
}

/**
 * 分组统计信息接口
 */
export interface GroupStats {
  name: string;
  count: number;
  avgLatency: number;
}

/**
 * 订阅配置文件接口（预留用于多订阅管理）
 */
export interface SubscriptionProfile {
  id: string;
  name: string;
  slug: string; // 用于生成 URL 的短标识
  includedGroups: string[]; // 包含的分组，空数组表示包含所有
  excludeDisabled: boolean; // 是否排除禁用节点
  token: string; // 访问令牌
}

/**
 * 导入结果统计接口
 */
export type ImportResult = {
  added: number;
  duplicates: number;
  errors: number;
};