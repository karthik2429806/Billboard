
import React, { useState, useEffect, useRef } from "react";
import { AptosClient } from "aptos";
import { motion } from "framer-motion";
import { Canvas, useFrame } from '@react-three/fiber';
import { Text, OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';

const NODE_URL = "https://fullnode.devnet.aptoslabs.com/v1";
const client = new AptosClient(NODE_URL);
const MODULE_ADDRESS = "0xebed1591c8a4ce44357af32209e5a06c483ebad28529d370880cccec898198e7";

interface Message {
  sender: string;
  content: string;
  timestamp: number;
}

// Enhanced Crypto Bubbles Component
const cryptoSymbols = ['₿', 'Ξ', '◎', '◈', 'Ⱥ', '∞', '∆'];
const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

const Bubble = ({ position, symbol, color }: { position: [number, number, number]; symbol: string; color: string }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const hoverRef = useRef(false);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x += 0.005;
      meshRef.current.rotation.y += 0.005;
      
      meshRef.current.position.y = position[1] + Math.sin(state.clock.getElapsedTime() * 0.5) * 0.5;
      
      meshRef.current.scale.lerp(
        new THREE.Vector3(
          hoverRef.current ? 1.3 : 1,
          hoverRef.current ? 1.3 : 1,
          hoverRef.current ? 1.3 : 1
        ),
        0.1
      );
    }
  });

  return (
    <mesh 
      position={position} 
      ref={meshRef}
      onPointerOver={() => (hoverRef.current = true)}
      onPointerOut={() => (hoverRef.current = false)}
    >
      <sphereGeometry args={[0.8, 32, 32]} />
      <meshStandardMaterial 
        color={new THREE.Color(color)} 
        transparent 
        opacity={0.9}
        roughness={0.2}
        metalness={0.7}
        emissive={new THREE.Color(color)}
        emissiveIntensity={0.3}
      />
      <Text
        position={[0, 0, 0.9]}
        fontSize={0.6}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
      >
        {symbol}
      </Text>
    </mesh>
  );
};

const CryptoBubbles = () => {
  return (
    <Canvas 
      camera={{ position: [0, 0, 15], fov: 45 }} 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
      }}
    >
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} intensity={1} />
      <pointLight position={[-10, -10, -10]} intensity={0.5} color="#8b5cf6" />
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
      
      {Array.from({ length: 15 }).map((_, i) => {
        const angle = (i / 15) * Math.PI * 2;
        const radius = 6 + Math.random() * 4;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius * 0.5;
        const z = (Math.random() - 0.5) * 15;
        const symbol = cryptoSymbols[Math.floor(Math.random() * cryptoSymbols.length)];
        const color = colors[Math.floor(Math.random() * colors.length)];
        
        return <Bubble key={i} position={[x, y, z]} symbol={symbol} color={color} />;
      })}
      <OrbitControls 
        enableZoom={false} 
        enablePan={false} 
        autoRotate 
        autoRotateSpeed={0.5}
        minPolarAngle={Math.PI / 3}
        maxPolarAngle={Math.PI / 3}
      />
    </Canvas>
  );
};

function App() {
  const [account, setAccount] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [walletAvailable, setWalletAvailable] = useState(false);

  // Check if Petra wallet is installed
  useEffect(() => {
    const checkWallet = () => {
      const petra = (window as any).petra;
      if (petra) {
        setWalletAvailable(true);
        // Check if already connected
        petra.isConnected().then((connected: boolean) => {
          if (connected) {
            petra.account().then((account: { address: string }) => {
              setAccount(account.address);
              setIsConnected(true);
              fetchMessages();
            });
          }
        });
        // Listen for account changes
        petra.onAccountChange((newAccount: { address: string } | null) => {
          if (newAccount?.address) {
            setAccount(newAccount.address);
            setIsConnected(true);
            fetchMessages();
          } else {
            handleDisconnect();
          }
        });
      } else {
        setWalletAvailable(false);
      }
    };

    checkWallet();
    window.addEventListener('petra#initialized', checkWallet, { once: true });

    return () => {
      window.removeEventListener('petra#initialized', checkWallet);
    };
  }, []);

  const handleDisconnect = () => {
    setAccount(null);
    setIsConnected(false);
    setMessages([]);
    setError(null);
  };

  const fetchMessages = async () => {
    if (!account) return;

    try {
      setError(null);
      const userRes: any = await client.view({
        function: `${MODULE_ADDRESS}::billboard::get_user_messages`,
        type_arguments: [],
        arguments: [account],
      });
      
      if (userRes && userRes[0] && Array.isArray(userRes[0])) {
        setMessages(userRes[0]);
      } else {
        const globalRes: any = await client.view({
          function: `${MODULE_ADDRESS}::billboard::get_messages`,
          type_arguments: [],
          arguments: [],
        });
        setMessages(globalRes && globalRes[0] ? globalRes[0] : []);
      }
    } catch (err: any) {
      console.error("Error fetching messages:", err);
      setMessages([]);
    }
  };

  const postMessage = async () => {
    if (!account || !message.trim()) return;

    try {
      setIsLoading(true);
      setError(null);

      const payload = {
        type: "entry_function_payload",
        function: `${MODULE_ADDRESS}::billboard::post_message`,
        type_arguments: [],
        arguments: [message.trim()],
      };

      const txnHash = await (window as any).petra.signAndSubmitTransaction(payload);
      await client.waitForTransactionWithResult(txnHash.hash);
      
      setMessage("");
      await fetchMessages();
    } catch (err: any) {
      console.error("Failed to post message:", err);
      setError(`Failed to post message: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const connectWallet = async () => {
    if (!walletAvailable) {
      setError("Petra Wallet not detected! Please install it from https://petra.app/");
      window.open("https://petra.app/", "_blank");
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      
      const petra = (window as any).petra;
      const response = await petra.connect();
      
      if (!response?.address) {
        throw new Error("No address returned from wallet");
      }

      setAccount(response.address);
      setIsConnected(true);
      await fetchMessages();
    } catch (err) {
      console.error("Wallet connection failed:", err);
      setError(`Failed to connect wallet: ${err instanceof Error ? err.message : String(err)}`);
      
      if (err instanceof Error && err.message.includes("User rejected the request")) {
        setError("Connection cancelled by user");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const disconnectWallet = async () => {
    try {
      if (walletAvailable) {
        await (window as any).petra.disconnect();
        handleDisconnect();
      }
    } catch (err) {
      console.error("Wallet disconnect failed:", err);
      setError("Failed to disconnect wallet");
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-br from-gray-900 via-purple-900 to-violet-900">
      <CryptoBubbles />
      <div className="absolute inset-0 bg-gradient-to-br from-gray-900/70 via-purple-900/50 to-violet-900/70 backdrop-blur-sm"></div>

      <div className="absolute top-6 right-6 z-50">
        {!isConnected ? (
          <motion.button
            whileHover={{ 
              scale: 1.05,
              boxShadow: walletAvailable ? "0 0 15px rgba(139, 92, 246, 0.7)" : "0 0 15px rgba(239, 68, 68, 0.7)"
            }}
            whileTap={{ scale: 0.95 }}
            onClick={connectWallet}
            disabled={isLoading}
            className={`px-6 py-3 text-sm font-semibold text-white rounded-full shadow-lg transition-all duration-300 disabled:opacity-50 flex items-center gap-2 ${
              walletAvailable 
                ? "bg-gradient-to-r from-purple-600 to-indigo-600" 
                : "bg-gradient-to-r from-red-500 to-pink-500"
            }`}
          >
            {isLoading ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Connecting...
              </>
            ) : walletAvailable ? (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"></path>
                </svg>
                Connect Wallet
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
                Install Petra
              </>
            )}
          </motion.button>
        ) : (
          <motion.button
            whileHover={{ scale: 1.05, boxShadow: "0 0 15px rgba(239, 68, 68, 0.5)" }}
            whileTap={{ scale: 0.95 }}
            onClick={disconnectWallet}
            className="px-6 py-3 text-sm font-semibold text-white rounded-full bg-gradient-to-r from-red-500 to-pink-500 shadow-lg transition-all duration-300 flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path>
            </svg>
            Disconnect
          </motion.button>
        )}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, type: 'spring' }}
        className="relative z-40 p-8 rounded-3xl bg-gradient-to-br from-gray-800/70 to-violet-900/70 backdrop-blur-xl shadow-2xl border border-white/10 w-full max-w-2xl mx-4"
      >
        <motion.div 
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="text-center mb-8"
        >
          <h1 className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-300 mb-2 drop-shadow-lg">
            Aptos Billboard
          </h1>
          <p className="text-purple-200">Decentralized messages on the blockchain</p>
        </motion.div>

        {error && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-6 p-4 rounded-xl bg-red-500/20 border border-red-500/40 text-red-100 backdrop-blur-sm"
          >
            <p className="text-sm flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
              {error}
            </p>
          </motion.div>
        )}

        {isConnected ? (
          <>
            <div className="mb-6 space-y-4">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                <input
                  type="text"
                  placeholder="Type your message..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-5 py-3 rounded-xl bg-gray-900/60 text-white border border-white/20 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent placeholder-purple-200/50"
                  onKeyPress={(e) => e.key === 'Enter' && postMessage()}
                />
              </motion.div>
              
              <motion.button
                whileHover={{ scale: 1.02, boxShadow: "0 0 20px rgba(16, 185, 129, 0.5)" }}
                whileTap={{ scale: 0.98 }}
                onClick={postMessage}
                disabled={!message.trim() || isLoading}
                className="w-full px-6 py-4 text-lg font-bold text-white rounded-xl bg-gradient-to-r from-green-500 to-teal-600 shadow-lg hover:opacity-90 transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path>
                </svg>
                {isLoading ? "Posting..." : "Post Message"}
              </motion.button>
            </div>

            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="bg-gray-900/50 rounded-xl p-4 border border-white/10 max-h-96 overflow-y-auto custom-scrollbar"
            >
              {messages.length > 0 ? (
                messages.map((msg, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="p-4 mb-3 rounded-lg bg-gradient-to-r from-gray-800/50 to-purple-900/30 backdrop-blur-sm border border-white/10 hover:border-purple-500/30 transition-all duration-300"
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-300">
                        {msg.sender.slice(2, 4)}
                      </div>
                      <p className="text-sm text-green-400 font-mono">{msg.sender.slice(0, 6)}...{msg.sender.slice(-4)}</p>
                      <span className="text-xs text-gray-400 ml-auto">
                        {new Date(msg.timestamp * 1000).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-lg text-white pl-11">{msg.content}</p>
                  </motion.div>
                ))
              ) : (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center p-8 text-gray-400"
                >
                  <svg className="w-12 h-12 mx-auto mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"></path>
                  </svg>
                  <p>No messages yet. Be the first to post!</p>
                </motion.div>
              )}
            </motion.div>
          </>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-center p-8"
          >
            <div className="inline-block p-5 mb-6 rounded-full bg-purple-900/30 border border-purple-500/20">
              <svg className="w-12 h-12 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
              </svg>
            </div>
            <h2 className="text-2xl font-semibold text-white mb-2">Connect Your Wallet</h2>
            <p className="text-purple-200 mb-6">To interact with the decentralized billboard</p>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={connectWallet}
              disabled={isLoading}
              className="px-8 py-3 text-white rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 shadow-lg transition-all duration-300 inline-flex items-center gap-2 disabled:opacity-50"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"></path>
              </svg>
              {walletAvailable ? "Connect Wallet" : "Install Petra"}
            </motion.button>
          </motion.div>
        )}
      </motion.div>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(192, 132, 252, 0.5);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(192, 132, 252, 0.8);
        }
      `}</style>
    </div>
  );
}

export default App;