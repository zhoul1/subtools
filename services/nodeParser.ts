import { NodeConfig, Protocol } from '../types';

/**
 * 辅助函数：安全的 Base64 编码
 * 解决 Unicode 字符（如中文备注）在 btoa 中报错的问题
 */
const safeBtoa = (str: string): string => {
  try {
    return btoa(
      encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (match, p1) => 
        String.fromCharCode(parseInt(p1, 16))
      )
    );
  } catch (e) {
    console.error("Base64 encode error:", e);
    // 降级处理：生成随机哈希防止应用崩溃
    return `hash-${Math.random().toString(36).substring(7)}`;
  }
};

/**
 * 辅助函数：安全的 Base64 解码
 * 兼容标准 Base64 和 URL Safe Base64，自动处理空白字符
 */
const safeAtob = (str: string): string => {
  try {
    // 移除可能存在的空白字符
    const cleanStr = str.replace(/\s/g, '');
    // 解码并处理 UTF-8 字符序列
    return decodeURIComponent(
      atob(cleanStr).split('').map(c => 
        '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)
      ).join('')
    );
  } catch (e) {
    // 降级处理：尝试直接解码，忽略错误
    try { return atob(str); } catch (e2) { return ''; }
  }
};

/**
 * 生成节点的唯一哈希 ID
 * 基于协议、认证信息、主机和端口生成，用于去重
 */
const generateNodeHash = (host: string, port: number, protocol: string, auth: string): string => {
  return safeBtoa(`${protocol}://${auth}@${host}:${port}`);
};

/**
 * 地区检测规则
 * 键为地区代码，值为匹配正则表达式
 */
const REGION_PATTERNS: Record<string, RegExp> = {
  'HK': /(hk|hong\s*kong|hongkong|hkg)/i,
  'JP': /(jp|japan|tokyo|osaka|nrt|kix)/i,
  'US': /(us|usa|united\s*states|america|los\s*angeles|san\s*francisco|new\s*york|lax|sfo|nyc)/i,
  'SG': /(sg|singapore|sin)/i,
  'TW': /(tw|taiwan|taipei|tpe)/i,
  'KR': /(kr|korea|seoul|icn)/i,
  'UK': /(uk|united\s*kingdom|london|lhr)/i,
  'DE': /(de|germany|frankfurt|fra)/i,
  'CN': /(cn|china|shanghai|beijing|shenzhen)/i,
  'FR': /(fr|france|paris)/i,
  'CA': /(ca|canada|toronto|montreal)/i,
  'AU': /(au|australia|sydney)/i,
  'IN': /(in|india|mumbai)/i,
  'RU': /(ru|russia|moscow)/i,
};

/**
 * 根据节点名称或主机名自动推断地区分组
 */
export const detectRegion = (name: string, host: string): string => {
  const text = `${name} ${host}`.toLowerCase();
  
  for (const [region, regex] of Object.entries(REGION_PATTERNS)) {
    if (regex.test(text)) return region;
  }
  return 'Others';
};

/**
 * 模拟延迟测试
 * 在无后端环境下模拟 ping 效果，不同地区返回不同范围的随机延迟
 */
export const mockLatencyTest = async (node: NodeConfig): Promise<number> => {
  return new Promise((resolve) => {
    // 模拟 10% 的超时概率
    const isTimeout = Math.random() > 0.9;
    if (isTimeout) {
      setTimeout(() => resolve(-1), 500);
      return;
    }
    
    // 根据地区设置基础延迟，增加真实感
    let baseLatency = 100;
    const group = node.group;
    if (['HK', 'JP', 'SG', 'TW'].includes(group)) baseLatency = 50;
    else if (['US', 'CA'].includes(group)) baseLatency = 150;
    else if (['UK', 'DE', 'FR'].includes(group)) baseLatency = 200;

    // 添加随机抖动 (0-50ms)
    const jitter = Math.floor(Math.random() * 50);
    const latency = baseLatency + jitter;
    
    setTimeout(() => resolve(latency), latency);
  });
};

/**
 * 解析 VMess 协议 (Base64 JSON 格式)
 */
const parseVmess = (url: string): NodeConfig | null => {
  try {
    const b64 = url.slice(8); // 去掉 vmess://
    const jsonStr = safeAtob(b64);
    if (!jsonStr) return null;

    const v = JSON.parse(jsonStr);
    
    // 校验必要字段
    if (!v.add || !v.id) return null;

    const host = v.add;
    const port = Number(v.port);
    const auth = v.id;
    const name = v.ps || `${host}:${port}`;

    return {
      id: generateNodeHash(host, port, Protocol.VMESS, auth),
      originalUrl: url,
      protocol: Protocol.VMESS,
      name,
      host,
      port,
      auth,
      sni: v.sni || v.host, 
      insecure: false, 
      group: detectRegion(name, host),
      status: 'active',
      addedAt: Date.now(),
    };
  } catch (e) {
    console.warn("VMess parse error", e);
    return null;
  }
};

/**
 * 解析 Shadowsocks 协议
 * 支持 SIP002 标准格式 (ss://base64(method:pass)@host:port) 和旧版格式
 */
const parseShadowsocks = (url: string): NodeConfig | null => {
  try {
    let body = url.substring(5); // 去掉 ss://
    let tag = '';
    
    // 提取 URL fragment (#备注)
    const hashIndex = body.indexOf('#');
    if (hashIndex !== -1) {
      tag = decodeURIComponent(body.substring(hashIndex + 1));
      body = body.substring(0, hashIndex);
    }

    let userInfo = '';
    let hostPort = '';

    // 判断格式：是包含 @ 分隔符还是纯 Base64
    if (body.includes('@')) {
       const parts = body.split('@');
       const up = parts[0]; // user:pass 部分
       hostPort = parts.slice(1).join('@');
       
       // user:pass 可能是 Base64 编码的
       if (!up.includes(':')) {
           try {
               userInfo = safeAtob(up);
           } catch {
               userInfo = up; 
           }
       } else {
           userInfo = up;
       }
    } else {
       // 旧版全 Base64 格式
       try {
           const decoded = safeAtob(body);
           const lastAt = decoded.lastIndexOf('@');
           if (lastAt !== -1) {
             userInfo = decoded.substring(0, lastAt);
             hostPort = decoded.substring(lastAt + 1);
           } else {
             return null;
           }
       } catch {
           return null;
       }
    }

    if (!userInfo || !hostPort) return null;

    const [method, ...passParts] = userInfo.split(':');
    const password = passParts.join(':');
    
    // 解析 Host 和 Port (处理 IPv6)
    let host = '';
    let portStr = '';
    const lastColon = hostPort.lastIndexOf(':');
    if (lastColon === -1) return null;
    
    portStr = hostPort.substring(lastColon + 1);
    host = hostPort.substring(0, lastColon);
    if (host.startsWith('[') && host.endsWith(']')) {
        host = host.slice(1, -1);
    }

    const port = parseInt(portStr, 10);
    if (!host || isNaN(port)) return null;

    const name = tag || `${host}:${port}`;

    return {
      id: generateNodeHash(host, port, Protocol.SHADOWSOCKS, password), 
      originalUrl: url,
      protocol: Protocol.SHADOWSOCKS,
      name: name,
      host: host,
      port: port,
      auth: password, 
      group: detectRegion(name, host),
      status: 'active',
      addedAt: Date.now(),
    };
  } catch (e) {
      console.warn("SS parse error", e);
      return null;
  }
};

/**
 * 通用 URL 解析入口
 * 根据协议前缀分发到不同的解析逻辑
 */
export const parseUrl = (url: string): NodeConfig | null => {
  try {
    const trimmed = url.trim();
    if (!trimmed) return null;

    if (trimmed.startsWith('vmess://')) return parseVmess(trimmed);
    if (trimmed.startsWith('ss://')) return parseShadowsocks(trimmed);

    // 标准 URL 格式解析 (Hysteria2, VLESS, Trojan)
    let u: URL;
    try {
      u = new URL(trimmed);
    } catch {
       return null;
    }

    // 协议标准化
    const protoStr = u.protocol.replace(':', '');
    let protocol = Protocol.UNKNOWN;
    if (protoStr === 'hysteria2' || protoStr === 'hy2') protocol = Protocol.HYSTERIA2;
    else if (protoStr === 'vless') protocol = Protocol.VLESS;
    else if (protoStr === 'trojan') protocol = Protocol.TROJAN;
    
    if (protocol === Protocol.UNKNOWN) return null;

    // 提取通用字段
    const name = decodeURIComponent(u.hash.slice(1)) || `${u.hostname}:${u.port}`;
    const query = new URLSearchParams(u.search);
    const host = u.hostname;
    const port = Number(u.port) || 443;
    // Hysteria2 的 auth 可能是 username:password 或直接在 path 中
    const auth = u.username || u.password || (u.pathname.startsWith('/') ? u.pathname.slice(1) : '');

    return {
      id: generateNodeHash(host, port, protocol, auth),
      originalUrl: trimmed,
      protocol,
      name,
      host,
      port,
      auth,
      sni: query.get('sni') || query.get('peer') || undefined,
      insecure: query.get('allowInsecure') === '1' || query.get('insecure') === '1',
      group: detectRegion(name, host), 
      status: 'active',
      addedAt: Date.now(),
    };

  } catch (e) {
    console.error("Parse error", e);
    return null;
  }
};

/**
 * 导出 Base64 订阅格式
 * 简单地将所有原始链接用换行连接并编码
 */
export const generateSubscriptionBase64 = (nodes: NodeConfig[]): string => {
  const urls = nodes.map(n => n.originalUrl).join('\n');
  return safeBtoa(urls);
};

/**
 * 格式化单个节点为 Clash Proxy 对象字符串
 * @param n 节点配置
 */
const formatClashProxy = (n: NodeConfig): string | null => {
  try {
    const common = `  - name: "${n.name}"`;
    let details = '';

    switch (n.protocol) {
      case Protocol.HYSTERIA2:
        details = `
    type: hysteria2
    server: ${n.host}
    port: ${n.port}
    password: ${n.auth}
    ${n.sni ? `sni: ${n.sni}` : ''}
    ${n.insecure ? `skip-cert-verify: true` : ''}`;
        break;

      case Protocol.VLESS:
        details = `
    type: vless
    server: ${n.host}
    port: ${n.port}
    uuid: ${n.auth}
    network: tcp
    tls: true
    udp: true
    ${n.sni ? `servername: ${n.sni}` : ''}
    ${n.insecure ? `skip-cert-verify: true` : ''}`;
        break;

      case Protocol.TROJAN:
        details = `
    type: trojan
    server: ${n.host}
    port: ${n.port}
    password: ${n.auth}
    udp: true
    ${n.sni ? `sni: ${n.sni}` : ''}
    ${n.insecure ? `skip-cert-verify: true` : ''}`;
        break;

      case Protocol.VMESS:
        details = `
    type: vmess
    server: ${n.host}
    port: ${n.port}
    uuid: ${n.auth}
    alterId: 0
    cipher: auto
    udp: true
    ${n.sni ? `servername: ${n.sni}` : ''}
    ${n.insecure ? `skip-cert-verify: true` : ''}`;
        break;

      default:
        return null;
    }

    // 移除空行并拼接
    return (common + details).replace(/^\s*[\r\n]/gm, '');
  } catch {
    return null;
  }
};

/**
 * 生成 Clash Meta (Mihomo) 配置文件
 * 包含 Proxies, Proxy Groups 和 Rules
 */
export const generateClashYaml = (nodes: NodeConfig[]): string => {
  const proxies: string[] = [];
  const proxyNames: string[] = [];

  nodes.forEach(n => {
    const proxyStr = formatClashProxy(n);
    if (proxyStr) {
      proxies.push(proxyStr);
      proxyNames.push(n.name);
    }
  });

  // Clash 基础配置头部
  const header = `port: 7890
socks-port: 7891
allow-lan: true
mode: rule
log-level: info
external-controller: 127.0.0.1:9090
dns:
  enable: true
  listen: 0.0.0.0:53
  enhanced-mode: fake-ip
  nameserver:
    - 8.8.8.8
    - 1.1.1.1`;

  const proxySection = `proxies:\n${proxies.join('\n')}`;
  
  // 自动生成策略组：包含手动选择和自动测速
  const proxyGroupSection = `proxy-groups:
  - name: "Select"
    type: select
    proxies:
      - "Auto"
${proxyNames.map(n => `      - "${n}"`).join('\n')}
  - name: "Auto"
    type: url-test
    url: http://www.gstatic.com/generate_204
    interval: 300
    proxies:
${proxyNames.map(n => `      - "${n}"`).join('\n')}`;

  const rulesSection = `rules:
  - GEOIP,LAN,DIRECT
  - GEOIP,CN,DIRECT
  - MATCH,Select`;

  return `${header}\n\n${proxySection}\n\n${proxyGroupSection}\n\n${rulesSection}`;
};