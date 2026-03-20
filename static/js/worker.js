const prices = {
    Cement: 450,
    Bricks: 8
};

function calculateTotal(){
    const product = document.getElementById("product").value;
    const qty = Number(document.getElementById("qty").value);

    if(product && qty){
        document.getElementById("total").value = prices[product] * qty;
    } else {
        document.getElementById("total").value = "";
    }
}

async function submitOrder(){

    const worker = document.getElementById("worker").value;
    const customer = document.getElementById("customer").value;
    const customer_email = document.getElementById("customer_email").value;
    const address = document.getElementById("address").value;
    const contact = document.getElementById("contact").value;
    const product = document.getElementById("product").value;
    const brand = document.getElementById("brand").value;
    const layers = document.getElementById("layers").value || "N/A";
    const color = document.getElementById("color").value;
    const size = document.getElementById("size").value;
    const qty = Number(document.getElementById("qty").value);
    const orderDate = document.getElementById("orderDate").value;
    const unitPrice = Number(getPrice(product, layers === "N/A" ? "" : layers, size) || 0);
    const totalPrice = unitPrice * (isNaN(qty) ? 0 : qty);


    if(!worker || !customer || !address || !contact || !product || !brand || !color || !size || !qty || !orderDate){
        alert("Fill all required details");
        return;
    }
    // Email is optional, but if present, validate
    if(customer_email && !/^\S+@\S+\.\S+$/.test(customer_email)){
        alert("Enter a valid customer email");
        return;
    }

    if(contact.length !== 10 || isNaN(contact)){
        alert("Contact must be exactly 10 digits");
        return;
    }

    try {
        const response = await fetch("/worker/save_order",{
            method:"POST",
            headers:{ "Content-Type":"application/json" },
            body:JSON.stringify({
                worker, customer, customer_email, address, contact, product, brand, layers, color, size, qty, orderDate, unitPrice, totalPrice
            })
        });
        const resJson = await response.json().catch(()=>({}));
        
        if(response.ok) {
            document.getElementById("msg").innerText =
                `✅ Order submitted by ${worker} | Unit: ₹${unitPrice.toLocaleString('en-IN')} | Total: ₹${totalPrice.toLocaleString('en-IN')}`;

            document.getElementById("worker").value="";
            document.getElementById("customer").value="";
            document.getElementById("customer_email").value="";
            document.getElementById("address").value="";
            document.getElementById("contact").value="";
            document.getElementById("product").value="";
            document.getElementById("brand").value="";
            document.getElementById("layers").value="";
            document.getElementById("color").value="";
            document.getElementById("size").value="";
            document.getElementById("qty").value="";
            document.getElementById("orderDate").value="";
            document.getElementById("unitPrice").value="";
            document.getElementById("totalPrice").value="";
            if(document.getElementById("layersContainer")) {
                document.getElementById("layersContainer").hidden = true;
            }
        } else {
            const msg = resJson.error || resJson.message || response.statusText || 'Unknown error';
            document.getElementById("msg").innerText = `❌ Error submitting order: ${msg}`;
            console.error('Order submit failed:', msg, resJson);
        }
    } catch(error) {
        console.error("Error:", error);
        document.getElementById("msg").innerText = `❌ Failed to submit order: ${error.message || error}`;
    }
}
