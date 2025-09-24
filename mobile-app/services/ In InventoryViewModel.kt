class InventoryViewModel : ViewModel() {
    private val apiService = RetrofitClient.createService(ApiService::class.java)

    fun getInventoryBySKU(sku: String) = viewModelScope.launch {
        try {
            val response = apiService.getInventoryBySKU(sku)
            if (response.isSuccessful) {
                _inventory.value = response.body() // LiveData to update UI
            } else {
                // Handle error
            }
        } catch (e: Exception) {
            // Handle exception
        }
    }

    // ... other functions for adding/updating inventory ...
}


// In ApiService.kt (Retrofit interface)
interface ApiService {
    @GET("inventory/{sku}")
    suspend fun getInventoryBySKU(@Path("sku") sku: String): Response<Inventory>
}


// Data Class (In Data Class)
data class Inventory(val product_id: Int, val quantity: Double, val unit_type: String, val location: String)