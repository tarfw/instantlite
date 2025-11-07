import { db } from "@/lib/db";
import { AppSchema } from "@/instant.schema";
import { InstaQLEntity, id } from "@instantdb/react-native";
import { View, Text, TextInput, TouchableOpacity, ScrollView, SafeAreaView } from "react-native";
import { useState } from "react";

type Todo = InstaQLEntity<AppSchema, "todos">;

function App() {
  const { isLoading: authLoading, user, error: authError } = db.useAuth();
  const { isLoading, error, data } = db.useQuery({
    todos: {
      $: { where: { userId: user?.id } },
    },
  });

  if (authLoading || (user && isLoading)) {
    return (
      <SafeAreaView className="flex-1 bg-white justify-center items-center">
        <Text className="text-black">Loading...</Text>
      </SafeAreaView>
    );
  }

  if (authError || error) {
    return (
      <SafeAreaView className="flex-1 bg-white justify-center items-center">
        <Text className="text-black">Error: {authError?.message || error?.message}</Text>
      </SafeAreaView>
    );
  }

  if (!user) {
    return <Login />;
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      <Main todos={data.todos} userId={user.id} />
    </SafeAreaView>
  );
}

function Main(props: { todos: Todo[]; userId: string }) {
  const { todos, userId } = props;
  const [newTodoText, setNewTodoText] = useState("");

  const addTodo = () => {
    if (newTodoText.trim()) {
      const now = new Date().toISOString();
      db.transact(
        db.tx.todos[id()].update({
          title: newTodoText.trim(),
          completed: false,
          createdAt: now,
          updatedAt: now,
          userId,
        })
      );
      setNewTodoText("");
    }
  };

  const toggleTodo = (todo: Todo) => {
    db.transact(
      db.tx.todos[todo.id].update({
        completed: !todo.completed,
        updatedAt: new Date().toISOString(),
      })
    );
  };

  const deleteTodo = (todo: Todo) => {
    db.transact(db.tx.todos[todo.id].delete());
  };

  return (
    <View className="flex-1">
      <View className="pt-2 pb-2 px-6 bg-white">
        <Text className="text-lg font-semibold text-gray-600 text-center">Instant Lite</Text>
      </View>
      <View className="pt-4 pb-4 px-6 bg-white border-b border-gray-200">
        <View className="flex-row justify-between items-center mb-6">
          <Text className="text-2xl font-bold text-black">Tasks</Text>
          <TouchableOpacity
            className="p-2"
            onPress={() => db.auth.signOut()}
          >
            <Text className="text-2xl text-gray-600">🚪</Text>
          </TouchableOpacity>
        </View>

        <View className="flex-row items-center">
          <TextInput
            className="flex-1 border border-gray-300 rounded-lg p-4 mr-3 text-black bg-gray-50"
            placeholder="Add a new task..."
            value={newTodoText}
            onChangeText={setNewTodoText}
            onSubmitEditing={addTodo}
          />
          <TouchableOpacity
            className="p-2"
            onPress={addTodo}
          >
            <Text className="text-3xl text-blue-500">➕</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView className="flex-1 bg-gray-50 px-6">
        <View className="py-4">
          {todos.length === 0 ? (
            <View className="items-center py-12">
              <Text className="text-gray-500 text-lg">No tasks yet</Text>
              <Text className="text-gray-400 text-sm mt-1">Add your first task above</Text>
            </View>
          ) : (
            todos.map((todo, index) => (
              <View
                key={todo.id}
                className="bg-white rounded-lg p-4 mb-2 border border-gray-200"
              >
                <View className="flex-row items-center">
                  <TouchableOpacity
                    onPress={() => toggleTodo(todo)}
                    className="mr-4 p-1"
                  >
                    <Text className={`text-xl ${todo.completed ? "text-green-500" : "text-gray-400"}`}>
                      {todo.completed ? "✓" : "○"}
                    </Text>
                  </TouchableOpacity>
                  <Text className={`flex-1 text-black text-base ${todo.completed ? "line-through text-gray-500" : ""}`}>
                    {todo.title}
                  </Text>
                  <TouchableOpacity
                    onPress={() => deleteTodo(todo)}
                    className="ml-3 p-1"
                  >
                    <Text className="text-gray-400 text-lg">🗑</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [isCodeSent, setIsCodeSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const sendCode = async () => {
    if (!email.trim()) return;
    setLoading(true);
    setError("");
    setMessage("");
    try {
      await db.auth.sendMagicCode({ email: email.trim() });
      setIsCodeSent(true);
      setMessage("Code sent! Check your email for the magic code.");
    } catch (err: any) {
      setError(err.message || "Failed to send code");
    }
    setLoading(false);
  };

  const signInWithCode = async () => {
    if (!code.trim()) return;
    setLoading(true);
    setError("");
    try {
      await db.auth.signInWithMagicCode({ email: email.trim(), code: code.trim() });
    } catch (err: any) {
      setError(err.message || "Invalid code");
    }
    setLoading(false);
  };

  return (
    <SafeAreaView className="flex-1 bg-white justify-center p-6">
      <View className="flex-1 justify-center">
        <Text className="text-3xl font-bold mb-2 text-center text-black">Todo Manager</Text>
        <Text className="text-lg mb-8 text-center text-gray-600">Stay organized with your tasks</Text>

        {!isCodeSent ? (
          <View>
            <Text className="text-base mb-2 text-black font-medium">Email Address</Text>
            <TextInput
              className="border border-gray-300 rounded-lg p-4 mb-4 text-black bg-gray-50"
              placeholder="Enter your email"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                setError("");
                setMessage("");
              }}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            {error ? <Text className="text-red-500 mb-2">{error}</Text> : null}
            {message ? <Text className="text-green-500 mb-2">{message}</Text> : null}
            <TouchableOpacity
              className="bg-blue-500 rounded-lg p-4"
              onPress={sendCode}
              disabled={loading || !email.trim()}
            >
              <Text className="text-white text-center font-bold text-base">
                {loading ? "Sending..." : "Send Magic Code"}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View>
            <Text className="text-base mb-2 text-black font-medium">Magic Code</Text>
            <Text className="text-sm mb-4 text-gray-600">Enter the 6-digit code sent to {email}</Text>
            <TextInput
              className="border border-gray-300 rounded-lg p-4 mb-4 text-black bg-gray-50 text-center text-lg font-mono"
              placeholder="000000"
              value={code}
              onChangeText={(text) => {
                setCode(text);
                setError("");
              }}
              keyboardType="number-pad"
              maxLength={6}
            />
            {error ? <Text className="text-red-500 mb-2">{error}</Text> : null}
            <TouchableOpacity
              className="bg-green-500 rounded-lg p-4 mb-3"
              onPress={signInWithCode}
              disabled={loading || !code.trim()}
            >
              <Text className="text-white text-center font-bold text-base">
                {loading ? "Signing in..." : "Sign In"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="bg-gray-200 rounded-lg p-4"
              onPress={() => {
                setIsCodeSent(false);
                setCode("");
                setError("");
                setMessage("");
              }}
            >
              <Text className="text-gray-700 text-center font-medium">Use Different Email</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

export default App;
