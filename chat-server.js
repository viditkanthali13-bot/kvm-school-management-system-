// ============================================================
// chat-server.js — Real-time Chat for KV Mandsaur Portal
// ============================================================

const fs = require('fs');
const path = require('path');

const CHAT_DIR = path.join(__dirname, 'data');

function readChat(groupId) {
  const file = path.join(CHAT_DIR, `chat_${groupId}.json`);
  if (!fs.existsSync(file)) return [];
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch(e) { return []; }
}

function writeChat(groupId, messages) {
  const file = path.join(CHAT_DIR, `chat_${groupId}.json`);
  // Keep only last 500 messages
  const trimmed = messages.slice(-500);
  fs.writeFileSync(file, JSON.stringify(trimmed, null, 2));
}

// Pre-defined groups
const GROUPS = {
  'staff-announcements': {
    id: 'staff-announcements',
    name: '📢 Staff Announcements',
    description: 'Principal ke announcements — sabhi staff members',
    icon: '📢',
    color: '#1A237E',
    members: ['principal', 'all-teachers'], // all teachers auto-added
  },
  'class-10-A': {
    id: 'class-10-A',
    name: '📚 Class 10-A Group',
    description: 'Class 10-A — Principal + Class Teacher + Subject Teachers',
    icon: '📚',
    color: '#2E7D32',
    classGroup: true,
    class: '10', section: 'A',
  },
  'class-9-B': {
    id: 'class-9-B',
    name: '📚 Class 9-B Group',
    description: 'Class 9-B — Principal + Class Teacher + Subject Teachers',
    icon: '📚',
    color: '#FF6F00',
    classGroup: true,
    class: '9', section: 'B',
  },
  'class-8-A': {
    id: 'class-8-A',
    name: '📚 Class 8-A Group',
    description: 'Class 8-A — Principal + Class Teacher + Subject Teachers',
    icon: '📚',
    color: '#0277BD',
    classGroup: true,
    class: '8', section: 'A',
  },
  'class-12-A': {
    id: 'class-12-A',
    name: '📚 Class 12-A Group',
    description: 'Class 12-A — Principal + Class Teacher + Subject Teachers',
    icon: '📚',
    color: '#6A1B9A',
    classGroup: true,
    class: '12', section: 'A',
  },
};

module.exports = function(app, server, readDB) {
  const WebSocket = require('ws');
  const wss = new WebSocket.Server({ server, path: '/ws' });

  // Connected clients: Map<ws, { userId, userName, role }>
  const clients = new Map();

  wss.on('connection', (ws) => {
    ws.on('message', (raw) => {
      let msg;
      try { msg = JSON.parse(raw); } catch(e) { return; }

      switch(msg.type) {

        // ─── AUTH ───────────────────────────────────────────
        case 'auth': {
          clients.set(ws, {
            userId:   msg.userId,
            userName: msg.userName,
            role:     msg.role,
          });
          ws.send(JSON.stringify({ type: 'auth_ok' }));
          break;
        }

        // ─── GET GROUPS ─────────────────────────────────────
        case 'get_groups': {
          const user = clients.get(ws);
          if (!user) return;
          const myGroups = getGroupsForUser(user);
          ws.send(JSON.stringify({ type: 'groups', groups: myGroups }));
          break;
        }

        // ─── GET MESSAGES ────────────────────────────────────
        case 'get_messages': {
          const messages = readChat(msg.groupId);
          ws.send(JSON.stringify({ type: 'messages', groupId: msg.groupId, messages }));
          break;
        }

        // ─── SEND MESSAGE ────────────────────────────────────
        case 'send_message': {
          const user = clients.get(ws);
          if (!user) return;

          const newMsg = {
            id:        Date.now().toString(),
            groupId:   msg.groupId,
            senderId:  user.userId,
            senderName:user.userName,
            senderRole:user.role,
            text:      msg.text,
            time:      new Date().toISOString(),
            type:      msg.msgType || 'text', // text | announcement | file
          };

          // Save
          const messages = readChat(msg.groupId);
          messages.push(newMsg);
          writeChat(msg.groupId, messages);

          // Broadcast to all in this group
          const broadcast = JSON.stringify({ type: 'new_message', message: newMsg });
          clients.forEach((clientUser, clientWs) => {
            if (clientWs.readyState === WebSocket.OPEN) {
              const clientGroups = getGroupsForUser(clientUser);
              if (clientGroups.find(g => g.id === msg.groupId)) {
                clientWs.send(broadcast);
              }
            }
          });
          break;
        }

        // ─── DELETE MESSAGE (Principal only) ─────────────────
        case 'delete_message': {
          const user = clients.get(ws);
          if (!user || user.role !== 'principal') return;
          const messages = readChat(msg.groupId).filter(m => m.id !== msg.messageId);
          writeChat(msg.groupId, messages);
          // Notify group
          const notif = JSON.stringify({ type: 'message_deleted', groupId: msg.groupId, messageId: msg.messageId });
          clients.forEach((cu, cw) => {
            if (cw.readyState === WebSocket.OPEN) cw.send(notif);
          });
          break;
        }

        // ─── ONLINE USERS ────────────────────────────────────
        case 'ping': {
          ws.send(JSON.stringify({ type: 'pong' }));
          // Also send online users count
          const onlineCount = clients.size;
          ws.send(JSON.stringify({ type: 'online_count', count: onlineCount }));
          break;
        }
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
    });

    ws.on('error', () => {
      clients.delete(ws);
    });
  });

  // ─── REST APIs for Chat ──────────────────────────────────────

  // Get groups for a user
  app.get('/api/chat/groups', (req, res) => {
    const { userId, role } = req.query;
    const user = { userId, role, userName: '' };
    res.json(getGroupsForUser(user));
  });

  // Get messages for a group
  app.get('/api/chat/messages/:groupId', (req, res) => {
    const messages = readChat(req.params.groupId);
    res.json(messages.slice(-100)); // last 100 messages
  });

  // Post message (REST fallback)
  app.post('/api/chat/message', (req, res) => {
    const { groupId, senderId, senderName, senderRole, text, msgType } = req.body;
    const newMsg = {
      id: Date.now().toString(),
      groupId, senderId, senderName, senderRole,
      text, time: new Date().toISOString(),
      type: msgType || 'text',
    };
    const messages = readChat(groupId);
    messages.push(newMsg);
    writeChat(groupId, messages);

    // Broadcast via WebSocket
    const broadcast = JSON.stringify({ type: 'new_message', message: newMsg });
    const WebSocket = require('ws');
    clients.forEach((cu, cw) => {
      if (cw.readyState === WebSocket.OPEN) {
        const cGroups = getGroupsForUser(cu);
        if (cGroups.find(g => g.id === groupId)) cw.send(broadcast);
      }
    });

    res.json({ success: true, message: newMsg });
  });

  // Get all groups info
  app.get('/api/chat/all-groups', (req, res) => {
    res.json(Object.values(GROUPS));
  });

  console.log('✅ Chat Server (WebSocket) Ready!');

  // Helper: which groups can this user see?
  function getGroupsForUser(user) {
    if (!user) return [];
    const result = [];

    Object.values(GROUPS).forEach(group => {
      if (user.role === 'principal') {
        // Principal sees ALL groups
        result.push(group);
      } else if (user.role === 'teacher') {
        // Teacher sees: staff-announcements + their class groups
        if (group.id === 'staff-announcements') {
          result.push(group);
        } else if (group.classGroup) {
          // Check if this teacher is incharge of this class
          const teachers = readDB('teachers') || [];
          const teacher = teachers.find(t => t.id === user.userId);
          if (teacher) {
            const incharge = teacher.classIncharge || '';
            const groupClass = `${group.class}-${group.section}`;
            if (incharge === groupClass) {
              result.push(group);
            } else {
              // Subject teacher — add to all class groups for now
              result.push(group);
            }
          }
        }
      }
    });

    return result;
  }
};
