module billboard_addr::billboard {
    use std::signer;
    use std::vector;
    use std::string::{Self, String};
    use aptos_framework::timestamp;

    /// Error codes
    const E_NOT_INITIALIZED: u64 = 1;
    const E_EMPTY_MESSAGE: u64 = 2;
    const E_ALREADY_INITIALIZED: u64 = 3;

    /// Message structure to store individual messages
    struct Message has store, copy, drop {
        sender: address,
        content: String,
        timestamp: u64,
    }

    /// Global billboard resource to store all messages
    struct Billboard has key {
        messages: vector<Message>,
    }

    /// Initialize the billboard - can be called by anyone if not already initialized
    public entry fun initialize(account: &signer) {
        let account_addr = signer::address_of(account);
        
        // Check if already initialized
        if (exists<Billboard>(account_addr)) {
            return
        };
        
        move_to(account, Billboard {
            messages: vector::empty<Message>(),
        });
    }

    /// Post a new message to the billboard
    public entry fun post_message(account: &signer, content: String) acquires Billboard {
        let sender = signer::address_of(account);
        
        // Check if message is not empty
        assert!(string::length(&content) > 0, E_EMPTY_MESSAGE);
        
        // Auto-initialize if not already done
        if (!exists<Billboard>(sender)) {
            move_to(account, Billboard {
                messages: vector::empty<Message>(),
            });
        };
        
        let billboard = borrow_global_mut<Billboard>(sender);
        
        let new_message = Message {
            sender,
            content,
            timestamp: timestamp::now_seconds(),
        };
        
        vector::push_back(&mut billboard.messages, new_message);
    }

    #[view]
    public fun get_messages(): vector<Message> acquires Billboard {
        let module_addr = @billboard_addr;
        
        if (!exists<Billboard>(module_addr)) {
            return vector::empty<Message>()
        };
        
        let billboard = borrow_global<Billboard>(module_addr);
        billboard.messages
    }

    #[view]
    public fun get_user_messages(user_addr: address): vector<Message> acquires Billboard {
        if (!exists<Billboard>(user_addr)) {
            return vector::empty<Message>()
        };
        
        let billboard = borrow_global<Billboard>(user_addr);
        billboard.messages
    }

    #[view]
    public fun get_message_count(): u64 acquires Billboard {
        let module_addr = @billboard_addr;
        
        if (!exists<Billboard>(module_addr)) {
            return 0
        };
        
        let billboard = borrow_global<Billboard>(module_addr);
        vector::length(&billboard.messages)
    }

    #[view]
    public fun get_messages_by_sender(sender: address): vector<Message> acquires Billboard {
        // For backward compatibility, return user's messages
        get_user_messages(sender)
    }

    #[view]
    public fun get_latest_messages(count: u64): vector<Message> acquires Billboard {
        let module_addr = @billboard_addr;
        
        if (!exists<Billboard>(module_addr)) {
            return vector::empty<Message>()
        };
        
        let billboard = borrow_global<Billboard>(module_addr);
        let total_messages = vector::length(&billboard.messages);
        let latest_messages = vector::empty<Message>();
        
        if (total_messages == 0) {
            return latest_messages
        };
        
        let start_index = if (count >= total_messages) {
            0
        } else {
            total_messages - count
        };
        
        let i = start_index;
        while (i < total_messages) {
            let message = vector::borrow(&billboard.messages, i);
            vector::push_back(&mut latest_messages, *message);
            i = i + 1;
        };
        
        latest_messages
    }

    #[view]
    public fun is_initialized(): bool {
        exists<Billboard>(@billboard_addr)
    }

    #[view]
    public fun is_user_initialized(user_addr: address): bool {
        exists<Billboard>(user_addr)
    }

    #[test_only]
    use std::string;

    #[test(account = @0x1)]
    public entry fun test_initialize_and_post(account: signer) acquires Billboard {
        // Initialize and post a message
        let message_content = string::utf8(b"Hello, World!");
        post_message(&account, message_content);
        
        // Verify the message was posted
        let user_addr = signer::address_of(&account);
        let messages = get_user_messages(user_addr);
        assert!(vector::length(&messages) == 1, 1);
        
        let first_message = vector::borrow(&messages, 0);
        assert!(first_message.sender == user_addr, 2);
        assert!(first_message.content == message_content, 3);
    }

    #[test(account = @billboard_addr, user1 = @0x123, user2 = @0x456)]
    public entry fun test_multiple_messages(account: signer, user1: signer, user2: signer) acquires Billboard {
        // Initialize first
        initialize(&account);
        
        // Post messages from different users
        post_message(&user1, string::utf8(b"First message"));
        post_message(&user2, string::utf8(b"Second message"));
        post_message(&user1, string::utf8(b"Third message"));
        
        // Verify messages are stored per user
        let user1_messages = get_user_messages(signer::address_of(&user1));
        assert!(vector::length(&user1_messages) == 2, 2);
        
        let user2_messages = get_user_messages(signer::address_of(&user2));
        assert!(vector::length(&user2_messages) == 1, 3);
    }
}