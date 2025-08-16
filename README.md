# On-chain Billboard Smart Contract

## Project Title
**On-chain Billboard - Decentralized Message Board Smart Contract**

## Project Description
The On-chain Billboard is a decentralized message board smart contract built on the Aptos blockchain using the Move programming language. This contract enables users to post and retrieve messages that are permanently stored on the blockchain, creating an immutable and transparent communication platform. Each user maintains their own billboard resource where they can post messages, while also having the ability to view messages from all users across the platform.

The smart contract implements a resource-based architecture utilizing Move's unique ownership model, ensuring secure message storage and retrieval. Messages are stored with metadata including sender address, content, and timestamp, providing a complete audit trail of all communications on the platform.

## Project Vision
Our vision is to create a **truly decentralized social communication platform** that:

- **Eliminates Censorship**: Messages stored on-chain cannot be deleted or modified by centralized authorities
- **Ensures Data Permanence**: All communications are permanently preserved on the blockchain
- **Promotes Transparency**: All message history is publicly verifiable and auditable  
- **Empowers Users**: Users have complete ownership and control over their data
- **Builds Trust**: Immutable timestamps and sender verification create a trustworthy communication environment
- **Demonstrates Web3 Principles**: Showcases the potential of decentralized applications for social interaction

We envision this as a foundation for building more complex decentralized social networks, reputation systems, and community governance platforms where every voice matters and cannot be silenced.

## Key Features

### 🔐 **Decentralized Architecture**
- Built on Aptos blockchain using Move smart contract language
- No central authority or single point of failure
- Immutable message storage with blockchain-level security

### 📝 **Message Management**
- **Post Messages**: Users can post text messages to their personal billboard
- **Auto-Initialization**: Billboard resources are automatically created when needed
- **Timestamped Records**: Each message includes precise blockchain timestamp
- **Sender Verification**: Cryptographic proof of message authorship

### 👀 **Data Retrieval**
- **Personal Messages**: View messages from specific user addresses
- **Global Message Access**: Retrieve messages from all users (where permitted)
- **Message Count Tracking**: Monitor total number of messages per user
- **Flexible Querying**: Multiple view functions for different data access patterns

### 🛡️ **Security Features**
- **Input Validation**: Empty message prevention and content verification
- **Resource Protection**: Proper initialization checks and access controls
- **Error Handling**: Comprehensive error codes for debugging and user feedback
- **Ownership Model**: Users maintain exclusive control over their billboard resources

### ⚡ **Performance Optimization**
- **Efficient Storage**: Optimized data structures for gas-efficient operations
- **View Functions**: Gas-free read operations for data retrieval
- **Scalable Design**: Per-user resource allocation prevents global state bloat

### 🧪 **Developer-Friendly**
- **Comprehensive Testing**: Full test suite with multiple scenarios
- **Clear Documentation**: Well-documented functions and error codes
- **Modular Design**: Clean separation of concerns for easy maintenance

## Future Scope

### 🚀 **Phase 1: Enhanced Messaging (Q1 2024)**
- **Message Categories**: Implement tagging and categorization system
- **Character Limits**: Add configurable message length restrictions
- **Rich Text Support**: Enable markdown formatting and links
- **Message Threading**: Reply and conversation threading capabilities

### 🌐 **Phase 2: Social Features (Q2 2024)**
- **User Profiles**: Implement user profile system with avatars and bio
- **Follow System**: Enable users to follow other users' billboards
- **Reputation System**: Build community-driven reputation scoring
- **Like/Reaction System**: Add emoji reactions and voting mechanisms

### 🔍 **Phase 3: Advanced Functionality (Q3 2024)**
- **Message Search**: Implement full-text search across all messages
- **Content Moderation**: Community-driven moderation with governance tokens
- **Message Encryption**: Private messaging with end-to-end encryption
- **File Attachments**: Support for images and document storage via IPFS

### 📊 **Phase 4: Analytics & Governance (Q4 2024)**
- **Analytics Dashboard**: User statistics and platform metrics
- **Governance Token**: Platform governance through token-based voting
- **Revenue Sharing**: Creator monetization and platform sustainability
- **Cross-chain Bridge**: Expand to other blockchain networks

### 🏢 **Phase 5: Enterprise Features (2025)**
- **Organization Billboards**: Corporate and team communication boards
- **Permission Systems**: Role-based access control for organizations
- **API Gateway**: RESTful API for third-party integrations
- **Mobile SDK**: Native mobile application development kit

## Contract Details

### 📋 **Contract Information**
- **Language**: Move
- **Blockchain**: Aptos
- **Network**: Devnet/Testnet/Mainnet compatible
- **Module Address**: `billboard_addr::billboard`
- **Resource Type**: `Billboard` (key ability)
- **Message Type**: `Message` (store, copy, drop abilities)

### 🏗️ **Architecture Overview**
```move
module billboard_addr::billboard {
    struct Message has store, copy, drop {
        sender: address,     // Message author
        content: String,     // Message content
        timestamp: u64,      // Block timestamp
    }

    struct Billboard has key {
        messages: vector<Message>,  // Message storage
    }
}
```

### ⚙️ **Entry Functions (Write Operations)**
| Function | Parameters | Description | Gas Cost |
|----------|------------|-------------|----------|
| `initialize()` | `account: &signer` | Initialize user's billboard resource | Low |
| `post_message()` | `account: &signer, content: String` | Post new message to billboard | Medium |

### 👁️ **View Functions (Read Operations)**
| Function | Parameters | Return Type | Description |
|----------|------------|-------------|-------------|
| `get_messages()` | None | `vector<Message>` | Get all messages from global billboard |
| `get_user_messages()` | `user_addr: address` | `vector<Message>` | Get messages from specific user |
| `get_message_count()` | None | `u64` | Get total message count from global billboard |
| `get_messages_by_sender()` | `sender: address` | `vector<Message>` | Get messages by sender (backward compatibility) |
| `get_latest_messages()` | `count: u64` | `vector<Message>` | Get most recent N messages |
| `is_initialized()` | None | `bool` | Check if global billboard exists |
| `is_user_initialized()` | `user_addr: address` | `bool` | Check if user billboard exists |

### 🚨 **Error Codes**
```move
const E_NOT_INITIALIZED: u64 = 1;      // Billboard not initialized
const E_EMPTY_MESSAGE: u64 = 2;        // Empty message content
const E_ALREADY_INITIALIZED: u64 = 3;  // Billboard already exists
```

### 🧪 **Testing Suite**
- **Unit Tests**: Individual function testing with various scenarios
- **Integration Tests**: End-to-end workflow testing
- **Edge Case Testing**: Error condition and boundary testing
- **Performance Tests**: Gas optimization verification

### 📊 **Gas Estimates**
| Operation | Estimated Gas | Notes |
|-----------|---------------|--------|
| Initialize Billboard | ~1,000 gas | One-time setup cost |
| Post Message | ~2,500 gas | Scales with message length |
| View Functions | 0 gas | Read-only operations |

### 🔧 **Deployment Commands**
```bash
# Compile contract
aptos move compile

# Run tests
aptos move test

# Deploy to network
aptos move deploy --named-addresses billboard_addr=<YOUR_ADDRESS>

# Initialize billboard (after deployment)
aptos move run --function-id <MODULE_ADDRESS>::billboard::initialize
```

### 📚 **Dependencies**
- **Aptos Framework**: Core blockchain functionality
- **Move Standard Library**: Basic data types and operations
- **String Library**: Text manipulation and validation
- **Timestamp Module**: Blockchain time functionality

### 🔗 **Integration Examples**
```javascript
// Frontend integration example
const postMessage = async (message) => {
  const payload = {
    type: "entry_function_payload",
    function: `${MODULE_ADDRESS}::billboard::post_message`,
    arguments: [message]
  };
  return await window.petra.signAndSubmitTransaction(payload);
};
```
**TransactionHistory**
![alt text](<Screenshot 2025-08-16 154013.png>)
---

**Contract Version**: 1.0.0  
**Last Updated**: August 2025  
**Maintained by**: Development Team  
**License**: MIT License